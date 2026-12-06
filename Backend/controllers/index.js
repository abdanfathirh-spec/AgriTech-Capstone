import { Farm, Crop } from '../models/index.js';

export async function dashboard(req, res) {
  const farms = await Farm.find({ owner: req.user.sub })
    .sort({ createdAt: -1 });

  const farmIds = farms.map(farm => farm._id);
  const crops = await Crop.find({ farm: { $in: farmIds } })
    .populate('farm', 'name')
    .sort({ createdAt: -1 });

  res.json({ farms, crops });
}

export async function saveFarm(req, res) {
  const { name, location, hectares } = req.body;
  const farm = await Farm.create({
    name,
    location,
    hectares,
    owner: req.user.sub,
  });

  res.status(201).json(farm);
}

export async function updateFarm(req, res, next) {
  const { id } = req.params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return res.status(400).json({ message: 'ID lahan tidak valid.' });
  }

  const { name, location, hectares } = req.body ?? {};
  const changes = {};

  for (const [key, value] of Object.entries({ name, location })) {
    if (value === undefined) continue;

    if (typeof value !== 'string' || !value.trim() || value.trim().length > 100) {
      return res.status(400).json({
        message: 'Nama dan lokasi lahan harus berisi 1 sampai 100 karakter.',
      });
    }
    changes[key] = value.trim();
  }

  if (hectares !== undefined) {
    const luas = typeof hectares === 'string' ? Number(hectares) : hectares;
    if (!Number.isFinite(luas) || luas < 0.01) {
      return res.status(400).json({ message: 'Luas lahan minimal 0,01 hektare.' });
    }
    changes.hectares = luas;
  }

  if (Object.keys(changes).length === 0) {
    return res.status(400).json({ message: 'Isi data lahan yang ingin diubah.' });
  }

  try {
    const farm = await Farm.findOneAndUpdate(
      { _id: id, owner: req.user.sub },
      { $set: changes },
      { new: true, runValidators: true }
    );

    if (!farm) {
      return res.status(404).json({ message: 'Lahan tidak ditemukan.' });
    }
    return res.json(farm);
  } catch (error) {
    return next(error);
  }
}

const busyFarms = new Set();

export async function saveCrop(req, res, next) {
  const { name, farm, stage } = req.body ?? {};

  if (typeof farm !== 'string' || !/^[a-f\d]{24}$/i.test(farm)) {
    return res.status(400).json({ message: 'Pilih lahan yang terdaftar.' });
  }

  const id = farm.toLowerCase();
  if (busyFarms.has(id)) {
    return res.status(409).json({ message: 'Lahan sedang diproses. Coba lagi.' });
  }

  busyFarms.add(id);
  try {
    const ownedFarm = await Farm.exists({ _id: id, owner: req.user.sub });
    if (!ownedFarm) {
      return res.status(404).json({ message: 'Lahan tidak ditemukan.' });
    }

    const crop = await Crop.create({ name, farm: id, stage });
    return res.status(201).json(crop);
  } catch (error) {
    return next(error);
  } finally {
    busyFarms.delete(id);
  }
}

export async function deleteFarm(req, res, next) {
  const id = req.params.id.toLowerCase();
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return res.status(400).json({ message: 'ID lahan tidak valid.' });
  }

  if (busyFarms.has(id)) {
    return res.status(409).json({ message: 'Lahan sedang diproses. Coba lagi.' });
  }

  busyFarms.add(id);
  try {
    const filter = { _id: id, owner: req.user.sub };
    if (!(await Farm.exists(filter))) {
      return res.status(404).json({ message: 'Lahan tidak ditemukan.' });
    }

    if (await Crop.exists({ farm: id })) {
      return res.status(409).json({
        message: 'Lahan masih memiliki tanaman dan belum bisa dihapus.',
      });
    }

    const result = await Farm.deleteOne(filter);
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Lahan tidak ditemukan.' });
    }

    return res.json({ message: 'Lahan berhasil dihapus.' });
  } catch (error) {
    return next(error);
  } finally {
    busyFarms.delete(id);
  }
}

export async function updateStage(req, res) {
  const stage = req.body?.stage;
  if (!['Tanam', 'Tumbuh', 'Panen'].includes(stage)) {
    return res.status(400).json({ message: 'Pilih tahap tanaman yang tersedia.' });
  }

  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(404).json({ message: 'Tanaman tidak ditemukan.' });
  }

  const farmIds = await Farm.distinct('_id', { owner: req.user.sub });
  const crop = await Crop.findOneAndUpdate(
    { _id: req.params.id, farm: { $in: farmIds } },
    { $set: { stage } },
    { runValidators: true, new: true }
  );

  if (!crop) {
    return res.status(404).json({ message: 'Tanaman tidak ditemukan.' });
  }

  res.json(crop);
}

export async function updateCropName(req, res, next) {
  const { id } = req.params;
  const name = req.body?.name;

  if (!/^[a-f\d]{24}$/i.test(id)) {
    return res.status(400).json({ message: 'ID tanaman tidak valid.' });
  }

  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    return res.status(400).json({
      message: 'Nama tanaman harus berisi 1 sampai 100 karakter.',
    });
  }

  try {
    const farmIds = await Farm.distinct('_id', { owner: req.user.sub });
    const crop = await Crop.findOneAndUpdate(
      { _id: id, farm: { $in: farmIds } },
      { $set: { name: name.trim() } },
      { new: true, runValidators: true }
    );

    if (!crop) {
      return res.status(404).json({ message: 'Tanaman tidak ditemukan.' });
    }

    return res.json(crop);
  } catch (error) {
    return next(error);
  }
}

export async function deleteCrop(req, res, next) {
  const { id } = req.params;

  if (!/^[a-f\d]{24}$/i.test(id)) {
    return res.status(400).json({ message: 'ID tanaman tidak valid.' });
  }

  try {
    const farmIds = await Farm.distinct('_id', { owner: req.user.sub });
    const result = await Crop.deleteOne({ _id: id, farm: { $in: farmIds } });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Tanaman tidak ditemukan.' });
    }

    return res.json({ message: 'Tanaman berhasil dihapus.' });
  } catch (error) {
    return next(error);
  }
}

export async function weather(req, res) {
  const { city, lat, lon } = req.query;
  const params = new URLSearchParams({ units: 'metric', lang: 'id' });

  if (lat !== undefined || lon !== undefined) {
    const validCoordinate = (value, limit) =>
      typeof value === 'string' &&
      value.trim() !== '' &&
      Number.isFinite(Number(value)) &&
      Math.abs(Number(value)) <= limit;

    if (!validCoordinate(lat, 90) || !validCoordinate(lon, 180)) {
      return res.status(400).json({ message: 'Koordinat lokasi tidak valid.' });
    }

    params.set('lat', String(Number(lat)));
    params.set('lon', String(Number(lon)));
  } else {
    if (typeof city !== 'string' || !city.trim() || city.trim().length > 100) {
      return res.status(400).json({ message: 'Masukkan nama kota.' });
    }

    params.set('q', city.trim());
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      message: 'Kunci OpenWeather belum dikonfigurasi.',
    });
  }

  params.set('appid', apiKey);
  const url = new URL('https://api.openweathermap.org/data/2.5/weather');
  url.search = params.toString();

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  } catch (error) {
    console.error('Koneksi OpenWeather:', error.name, error.cause?.code);
    return res.status(502).json({
      message: 'Layanan cuaca tidak dapat dihubungi.',
    });
  }

  if (response.status === 404) {
    return res.status(404).json({ message: 'Lokasi tidak ditemukan.' });
  }

  if (!response.ok) {
    return res.status(502).json({ message: 'Layanan cuaca gagal merespons.' });
  }

  try {
    const data = await response.json();
    const forecastUrl = new URL(url);
    forecastUrl.pathname = '/data/2.5/forecast';
    forecastUrl.searchParams.set('cnt', '4');
    let forecast = [];
    try {
      const next = await fetch(forecastUrl, { signal: AbortSignal.timeout(4000) });
      if (next.ok) {
        const entries = (await next.json()).list;
        forecast = entries.map(entry => ({
          time: entry.dt, temperature: entry.main.temp, condition: entry.weather[0].description,
        }));
      }
    } catch {
      // Current conditions remain useful when the separate forecast service is unavailable.
    }
    return res.json({
      forecast, pressure: data.main.pressure, icon: data.weather[0].icon,
      city: data.name,
      temperature: data.main.temp,
      humidity: data.main.humidity,
      wind: data.wind.speed,
      condition: data.weather[0].description,
    });
  } catch (error) {
    console.error('Respons OpenWeather:', error.name);
    return res.status(502).json({ message: 'Data cuaca gagal dibaca.' });
  }
}