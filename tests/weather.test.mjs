import test from 'node:test';
import assert from 'node:assert/strict';
import { weather } from '../Backend/controllers/index.js';

test('Cuaca kota dan koordinat memetakan respons provider ke dashboard', async t => {
  const oldKey = process.env.OPENWEATHER_API_KEY;
  process.env.OPENWEATHER_API_KEY = 'nilai-uji';
  t.after(() => {
    if (oldKey === undefined) delete process.env.OPENWEATHER_API_KEY;
    else process.env.OPENWEATHER_API_KEY = oldKey;
  });
  for (const query of [{city:'Pekanbaru'}, {lat:'0.51',lon:'101.45'}]) {
    const paths = [];
    const stub = t.mock.method(globalThis, 'fetch', async url => {
      paths.push(url.pathname);
      const params = url.searchParams;
      if (query.city) assert.equal(params.get('q'),query.city);
      else assert.equal(params.get('lat'),query.lat);
      const data = { name:'Lokasi contoh', main:{temp:28,humidity:80,pressure:1009}, wind:{speed:2}, weather:[{description:'berawan',icon:'03d'}] };
      return Response.json(url.pathname.endsWith('/forecast') ? { list:[{...data,dt:1700000000}] } : data);
    });
    const res = { status(code){ this.code = code; return this; }, json(body){return body;} };
    const result = await weather({query},res);
    assert.equal(result.temperature,28);
    assert.equal(result.forecast.length,1);
    assert.equal(result.pressure,1009);
    assert.deepEqual(paths,['/data/2.5/weather','/data/2.5/forecast']);
    stub.mock.restore();
  }
});
