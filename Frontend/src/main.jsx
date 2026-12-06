import { Services, Journal } from './Operations.jsx';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const stages = ['Tanam', 'Tumbuh', 'Panen'];
let accessToken = '';

async function request(path, method = 'GET', body) {
  const response = await fetch('/api' + path, {
    method,
    headers: {
  ...(body ? { 'Content-Type': 'application/json' } : {}),
  ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || 'API tidak dapat dihubungi.');
  return data;
}

function OrderQuantity({ product, onOrdered }) {
  const [quantity, setQuantity] = useState('1');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [orderId, setOrderId] = useState('');

  const amount = Number(quantity);
  const valid = Number.isSafeInteger(amount) &&
    amount >= 1 && amount <= product.stock;

  async function placeOrder(event) {
    event.preventDefault();
    if (!valid || busy) return;

    // Backend mengharapkan ID berupa 24 karakter heksadesimal.
    const id = orderId || crypto.randomUUID().replaceAll('-', '').slice(0, 24);
    setOrderId(id);
    setBusy(true);
    setError('');

    try {
      await request('/orders', 'POST', {
        productId: product._id,
        quantity: amount,
        orderId: id,
      });
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
      return;
    }

    onOrdered(`Pesanan tercatat: ${amount} unit ${product.name}.`);
  }

  if (product.stock === 0) return <p>Stok habis.</p>;

  return (
    <form onSubmit={placeOrder}>
      <label>
        Jumlah pesanan
        <input
          type="number"
          min="1"
          max={product.stock}
          step="1"
          value={quantity}
          disabled={busy}
          onChange={event => {
            setQuantity(event.target.value);
            setOrderId('');
            setError('');
          }}
        />
      </label>

      <p>
        {valid
          ? `Total: Rp${(amount * product.price).toLocaleString('id-ID')}`
          : `Masukkan jumlah antara 1 dan ${product.stock}.`}
      </p>

      {error && <p role="alert">{error}</p>}

      <button type="submit" disabled={!valid || busy}>
        {busy ? 'Memproses…' : 'Pesan'}
      </button>
    </form>
  );
}

function ProductCatalog({ canAdd = false, onOrdered }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;

    request('/products')
      .then(data => {
        if (active) setProducts(data.products);
      })
      .catch(failure => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  async function saveProduct(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);

    setSaving(true);
    setError('');
    setNotice('');

    try {
      const { product } = await request('/admin/products', 'POST', {
        name: values.get('name').trim(),
        price: Number(values.get('price')),
        stock: Number(values.get('stock')),
      });

      setProducts(current =>
        [...current, product].sort((a, b) => a.name.localeCompare(b.name, 'id'))
      );
      form.reset();
      setNotice(`${product.name} berhasil ditambahkan.`);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel">
      <h2>Katalog produk</h2>

      {canAdd && (
        <form onSubmit={saveProduct}>
          <label>
            Nama produk
            <input name="name" required maxLength={100} />
          </label>
          <label>
            Harga per unit (Rp)
            <input name="price" type="number" min="0" step="1" required />
          </label>
          <label>
            Stok (unit)
            <input name="stock" type="number" min="0" step="1" required />
          </label>
          <button type="submit" disabled={saving || loading}>
            {saving ? 'Menyimpan…' : 'Tambah produk'}
          </button>
        </form>
      )}

      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {loading && <p>Memuat produk…</p>}
      {!loading && !error && products.length === 0 && <p>Belum ada produk.</p>}

      {products.length > 0 && (
        <ul>
          {products.map(product => (
            <li key={product._id}>
              <strong>{product.name}</strong>
              <small>
                Rp{product.price.toLocaleString('id-ID')} per unit · Stok {product.stock}
              </small>
              {canAdd && <form onSubmit={async event => {
                event.preventDefault();
                const form = event.currentTarget;
                setSaving(true); setError('');
                try {
                  const updated = await request('/admin/products/' + product._id + '/restock', 'POST', {
                    quantity: Number(new FormData(form).get('quantity')),
                  });
                  setProducts(items => items.map(item => item._id === updated._id ? updated : item));
                  form.reset();
                } catch (e) { setError(e.message); } finally { setSaving(false); }
              }}><label>Tambah stok<input name="quantity" required type="number" step="1" min="1" /></label>
              <button disabled={saving}>Simpan stok</button></form>}
              {!canAdd && <OrderQuantity product={product} onOrdered={onOrdered} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    request('/orders')
      .then(data => {
        if (active) setOrders(data.orders);
      })
      .catch(failure => {
        if (active) setError(failure.message);
      });

    return () => { active = false; };
  }, []);

  return (
    <section className="panel">
      <h2>Pesanan saya</h2>

      {error && <p role="alert">{error}</p>}
      {!error && orders === null && <p>Memuat pesanan…</p>}
      {orders?.length === 0 && <p>Belum ada pesanan.</p>}

      {orders?.length > 0 && (
        <ul>
          {orders.map(order => (
            <li key={order._id}>
              <strong>{order.productName}</strong>
              <small>
                {order.quantity} unit × Rp{order.unitPrice.toLocaleString('id-ID')}
                {' · Total Rp'}
                {(order.quantity * order.unitPrice).toLocaleString('id-ID')}
              </small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Weather() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadWeather(getParams) {
    setBusy(true);
    setError('');
    setResult(null);

    try {
      const params = await getParams();
      setResult(await request('/weather?' + new URLSearchParams(params)));
    } catch (failure) {
      setError(failure.message || 'Cuaca belum bisa dimuat.');
    } finally {
      setBusy(false);
    }
  }

  function search(event) {
    event.preventDefault();
    const city = new FormData(event.currentTarget).get('city').trim();
    return loadWeather(() => ({ city }));
  }

  function getLocationParams() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Lokasi perangkat tidak tersedia. Masukkan nama kota.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        ({ coords }) => resolve({
          lat: coords.latitude,
          lon: coords.longitude,
        }),
        failure => {
          const messages = {
            1: 'Izin lokasi ditolak. Kamu bisa mencari cuaca lewat nama kota.',
            2: 'Lokasi perangkat belum tersedia. Coba lagi atau masukkan nama kota.',
            3: 'Pencarian lokasi terlalu lama. Coba lagi atau masukkan nama kota.',
          };
          reject(new Error(messages[failure.code] || 'Lokasi gagal dibaca.'));
        },
        { timeout: 10000, maximumAge: 60000 }
      );
    });
  }

  return (
    <section className="panel">
      <h2>Cuaca saat ini</h2>

      <form onSubmit={search}>
        <label>
          Kota
          <input name="city" placeholder="Misalnya Bandung" required maxLength={100} />
        </label>
        <button type="submit" disabled={busy}>Cari cuaca</button>
        <button
          type="button"
          disabled={busy}
          onClick={() => loadWeather(getLocationParams)}
        >
          Gunakan lokasi saya
        </button>
      </form>

      {busy && <p role="status">Mencari cuaca…</p>}
      {error && <p role="alert">{error}</p>}
      {result && (
        <p aria-live="polite">
          <strong>{result.city || 'Lokasi saat ini'} · {result.temperature} °C</strong>
          <br />
          {result.icon && <img width="32" height="32" alt="" src={`https://openweathermap.org/img/wn/${result.icon}.png`} />}
          {result.condition} · Tekanan {result.pressure} hPa · Kelembapan {result.humidity}% · Angin {result.wind} m/detik
          <br /><small>{result.forecast?.length ? "Prakiraan berikutnya" : "Prakiraan belum tersedia."}</small>
          {result.forecast?.map(f => <small key={f.time}>{new Date(f.time * 1000).toLocaleString("id-ID")} · {f.temperature} °C · {f.condition}</small>)}
        </p>
      )}
    </section>
  );
}

function App({ user, onLogout }) {
const [editingFarm, setEditingFarm] = useState(null);
const [orderVersion, setOrderVersion] = useState(0);
const [orderNotice, setOrderNotice] = useState('');

function handleOrdered(message) {
  setOrderNotice(message);
  setOrderVersion(version => version + 1);
}
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { farms, crops } = data || { farms: [], crops: [] };

  async function refresh() {
    setData(await request('/dashboard'));
  }

  useEffect(() => {
    refresh().catch(failure => setError(failure.message));
  }, []);

  async function change(path, method, values, form) {
    setBusy(true);
    setError('');
    try {
      await request(path, method, values);
      form?.reset();
      await refresh();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function save(path) {
    return event => {
      event.preventDefault();
      const form = event.currentTarget;
      change(path, 'POST', Object.fromEntries(new FormData(form)), form);
    };
  }

  return <>
    <header>
  <div className="wrap">
    <strong>AgriTech</strong>
    <span>Dashboard petani · {user.name}</span>
    <button type="button" onClick={onLogout}>Keluar</button>
  </div>
</header>
    <main className="wrap">
      <div className="hero"><h1>Kelola lahan dan tanaman</h1><p>Catat lahan, pantau tahap pertumbuhan, dan cek cuaca di sekitar kebun.</p></div>
      <div className="stats">
        <div><span>Lahan terdaftar</span><strong>{data ? farms.length : '–'}</strong></div>
        <div><span>Tanaman tercatat</span><strong>{data ? crops.length : '–'}</strong></div>
        <div><span>Total luas</span><strong>{data ? farms.reduce((sum, farm) => sum + farm.hectares, 0).toLocaleString('id-ID') + ' ha' : '–'}</strong></div>
      </div>
      {error && <p className="notice" role="alert">{error} <button type="button" onClick={() => { setError(''); refresh().catch(failure => setError(failure.message)); }}>Muat ulang data</button></p>}
      <div className="grid">
      <section className="panel">
  <h2>{editingFarm ? 'Edit lahan' : 'Lahan'}</h2>

  <form
    key={editingFarm?._id ?? 'tambah-lahan'}
    onSubmit={editingFarm ? event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);

      return change(`/farms/${editingFarm._id}`, 'PATCH', {
        name: values.get('name'),
        location: values.get('location'),
        hectares: Number(values.get('hectares')),
      });
    } : save('/farms')}
  >
    <label>
      Nama lahan
      <input name="name" defaultValue={editingFarm?.name ?? ''} required maxLength={100} />
    </label>

    <label>
      Lokasi
      <input name="location" defaultValue={editingFarm?.location ?? ''} required maxLength={100} />
    </label>

    <label>
      Luas (hektare)
      <input
        name="hectares"
        type="number"
        min="0.01"
        step="0.01"
        defaultValue={editingFarm?.hectares ?? ''}
        required
      />
    </label>

    <button type="submit" disabled={busy || !data}>
      {editingFarm ? 'Simpan perubahan' : 'Tambah lahan'}
    </button>

    {editingFarm && (
      <button type="button" disabled={busy} onClick={() => setEditingFarm(null)}>
        Kembali ke tambah lahan
      </button>
    )}
  </form>

  {data && (farms.length ? (
    <ul>
      {farms.map(farm => (
        <li key={farm._id}>
          <strong>{farm.name}</strong>
          <small>{farm.location} · {farm.hectares} ha</small>
          <button type="button" disabled={busy} onClick={() => setEditingFarm(farm)}>
            Edit
          </button>
          <button
  type="button"
  disabled={busy || crops.some(crop => (crop.farm?._id ?? crop.farm) === farm._id)}
  onClick={() => {
    if (window.confirm(`Hapus lahan "${farm.name}"?`)) {
      change(`/farms/${farm._id}`, 'DELETE');
    }
  }}
>
  Hapus
</button>
        </li>
      ))}
    </ul>
  ) : <p>Belum ada lahan.</p>)}
</section>
<section className="panel">
  <h2>Tanaman</h2>

  <form onSubmit={save('/crops')}>
    <label>
      Nama tanaman
      <input name="name" required maxLength={100} />
    </label>

    <label>
      Lahan
      <select name="farm" required defaultValue="">
        <option value="" disabled>Pilih lahan</option>
        {farms.map(farm => (
          <option key={farm._id} value={farm._id}>{farm.name}</option>
        ))}
      </select>
    </label>

    <label>
      Tahap
      <select name="stage">
        {stages.map(stage => <option key={stage}>{stage}</option>)}
      </select>
    </label>

    <button disabled={busy || !farms.length}>Tambah tanaman</button>
  </form>

  {data && (crops.length ? (
    <ul>
      {crops.map(crop => (
        <li key={crop._id}>
          <strong>{crop.name}</strong>
          <small>{crop.farm?.name}</small>
          <details><summary>Kalender tanaman</summary>
          <form onSubmit={event => {
            event.preventDefault();
            change('/crops/' + crop._id + '/calendar', 'PATCH', Object.fromEntries(new FormData(event.currentTarget)));
          }}>
            <label>Tanggal tanam<input type="date" name="plantingDay" required defaultValue={crop.plantingDay} /></label>
            <label>Rencana panen<input type="date" name="harvestDay" required defaultValue={crop.harvestDay} /></label>
            <button disabled={busy}>Simpan jadwal</button>
          </form></details>
          <label>
            Tahap
            <select
              value={crop.stage}
              disabled={busy}
              onChange={event =>
                change(`/crops/${crop._id}/stage`, 'PATCH', {
                  stage: event.target.value,
                })
              }
            >
              {stages.map(stage => <option key={stage}>{stage}</option>)}
            </select>
          </label>
          <button
  type="button"
  disabled={busy}
  onClick={() => {
    const input = window.prompt('Nama baru tanaman', crop.name);
    if (input === null) return;

    const name = input.trim();
    if (!name || name.length > 100) {
      setError('Nama tanaman harus berisi 1 sampai 100 karakter.');
      return;
    }

    if (name !== crop.name) {
      change(`/crops/${crop._id}/name`, 'PATCH', { name });
    }
  }}
>
  Edit nama
</button>
          <button
  type="button"
  disabled={busy}
  onClick={() => {
    if (window.confirm(`Hapus tanaman "${crop.name}"?`)) {
      change(`/crops/${crop._id}`, 'DELETE');
    }
  }}
>
  Hapus tanaman
</button>
        </li>
      ))}
    </ul>
  ) : <p>Belum ada tanaman.</p>)}
</section>
        <Weather />
        <ProductCatalog key={`catalog-${orderVersion}`} onOrdered={handleOrdered} />
        <MyOrders key={`orders-${orderVersion}`} /> {orderNotice && <p role="status">{orderNotice}</p>}
        <section className="panel">
  <h2>Informasi tanaman</h2>

  <details>
    <summary>Padi</summary>
    <p>
      Saat mencatat padi, pilih lahan sawah tempat padi ditanam.
      Gunakan tahap Tanam saat penanaman, Tumbuh selama pertumbuhan,
      dan Panen ketika padi dipanen.
    </p>
  </details>

  <details>
    <summary>Kelapa sawit</summary>
    <p>
      Pilih kebun tempat sawit ditanam. Pada tanaman yang sudah
      menghasilkan, tahap Panen menandai kegiatan memanen tandan buah.
      Pohonnya tetap dapat menghasilkan buah untuk panen berikutnya.
    </p>
  </details>
</section>
      </div>
      <Journal farms={farms} request={request} refresh={refresh} />
      <Services request={request} />
    </main>
  </>;
}

function LoginPage({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  function switchMode() {
    setIsRegister(!isRegister);
    setError('');
    setNotice('');
  }

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = {
      email: email.trim(),
      password: form.get('password'),
    };

    setError('');
    setNotice('');
    setBusy(true);

    try {
      if (isRegister) {
        await request('/auth/register', 'POST', {
          ...credentials,
          name: form.get('name').trim(),
        });

        setIsRegister(false);
        setNotice('Akun petani berhasil dibuat. Silakan masuk.');
      } else {
        const result = await request('/auth/login', 'POST', credentials);

        if (!result.token || !result.user) {
          throw new Error('Respons login tidak lengkap. Silakan coba lagi.');
        }

        onLogin(result);
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
<main className="auth-page">
  <section className="auth-card">
        <h1>{isRegister ? 'Daftar akun petani' : 'Masuk ke AgriTech'}</h1>

        {notice && <p role="status">{notice}</p>}

        <form key={isRegister ? 'register' : 'login'} onSubmit={submit}>
          {isRegister && (
            <label>
              Nama
              <input name="name" autoComplete="name" maxLength={100} required />
            </label>
          )}

          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
            />
          </label>

          <label>
            {isRegister ? 'Password (minimal 8 karakter)' : 'Password'}
            <input
              name="password"
              type="password"
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              minLength={isRegister ? 8 : undefined}
              required
            />
          </label>

          {error && <p role="alert">{error}</p>}

          <button type="submit" disabled={busy}>
            {busy ? 'Memproses…' : isRegister ? 'Daftar' : 'Masuk'}
          </button>
        </form>

        <button type="button" onClick={switchMode} disabled={busy}>
          {isRegister ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
        </button>
      </section>
    </main>
  );
}

function AdminDashboard({ user, onLogout }) {
  const [message, setMessage] = useState('');
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

request('/admin/dashboard')
  .then(data => {
    if (!active) return;

    if (!Array.isArray(data.users)) {
      setError('Daftar pengguna belum dikirim oleh backend.');
      return;
    }

    setUsers(data.users);
    setMessage(data.message);
  })
      .catch(failure => {
        if (active) setError(failure.message);
      });

    return () => { active = false; };
  }, []);

  return (
    <>
      <header>
        <div className="wrap">
          <strong>AgriTech</strong>
          <span>Dashboard admin · {user.name}</span>
          <button type="button" onClick={onLogout}>Keluar</button>
        </div>
      </header>
      <main className="wrap">
        <section className="panel">
          <h1>Dashboard admin</h1>
          {error
            ? <p role="alert">{error}</p>
            : <p aria-live="polite">{message || 'Memuat dashboard…'}</p>}
            {message && !error && (
  <>
    <h2>Pengguna terdaftar ({users.length})</h2>
    <ul>
      {users.map(user => (
        <li key={user._id}>
          <strong>{user.name}</strong>
              {user.role === 'farmer' && <button disabled={user.verified} onClick={async () => {
                try {
                  await request('/admin/users/' + user._id + '/verify','PATCH');
                  setUsers(items => items.map(item => item._id === user._id ? {...item,verified:true} : item));
                } catch(e) { setError(e.message); }
              }}>{user.verified ? 'Terverifikasi' : 'Verifikasi akun'}</button>}
          <small>{user.email} · {user.role === 'admin' ? 'Admin' : 'Petani'}</small>
        </li>
      ))}
    </ul>
  </>
)}
        </section>
         <ProductCatalog canAdd />
         <Services request={request} admin />
      </main>
    </>
  );
}

function AgriTechApp() {
  const [user, setUser] = useState(null);

  function handleLogin(result) {
    accessToken = result.token;
    setUser(result.user);
  }

  function handleLogout() {
    accessToken = '';
    setUser(null);
  }

if (!user) {
  return <LoginPage onLogin={handleLogin} />;
}

if (user.role === 'admin') {
  return <AdminDashboard user={user} onLogout={handleLogout} />;
}

return <App user={user} onLogout={handleLogout} />;
}

createRoot(document.getElementById('root')).render(<AgriTechApp />);
