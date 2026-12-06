import React, { useState, useEffect } from 'react';

const fields = [['moisture','Kelembapan tanah (%)'], ['water','Air (liter)'], ['fertilizer','Pupuk (kg)'], ['harvest','Hasil panen (kg)']];
const choices = values => values.map(value => <option key={value}>{value}</option>);
const format = value => value.toLocaleString('id-ID', { maximumFractionDigits: 2 });
function downloadReport(rows) {
  const columns = ['Lahan','Tanggal','Kegiatan','Irigasi','Kelembapan (%)','Hara','Air (L)','Pupuk (kg)','Panen (kg)','Gejala hama','Catatan'];
  const lines = rows.map(r => [r.farmName,r.day,r.activity,r.irrigation,r.moisture,r.nutrient,r.water,r.fertilizer,r.harvest,r.pest ? 'Ya' : 'Tidak',r.note]);
  const cell = value => {
    const str = String(value ?? '');
    return '"' + (/^[=+@\-\t\r]/.test(str.trimStart()) ? "'" : '') + str.replaceAll('"','""') + '"';
  };
  const data = [columns,...lines].map(row => row.map(cell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF',data], {type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'laporan-lahan.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Journal({ farms, request, refresh }) {
  const [filter,setFilter] = useState('');
  const [yieldRate,setYieldRate] = useState('');
  const area = farms.filter(f => !filter || f._id === filter).reduce((sum,f) => sum + f.hectares,0);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const rows = farms.filter(f => !filter || f._id === filter).flatMap(f => (f.logs ?? []).map(log => ({...log,farmName:f.name}))).sort((a,b) => b.day.localeCompare(a.day));
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    for (const [key] of fields) data[key] = data[key] === '' ? null : Number(data[key]);
    data.pest = data.pest === 'on';
    setBusy(true);
    try {
      await request('/farms/' + data.farm + '/log','POST',data);
      form.reset();
      await refresh();
      setMessage('Catatan tersimpan.');
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <section className="panel operations"><h2>Jurnal dan laporan lahan</h2>
    <details><summary>Catat kondisi dan kegiatan</summary>
    <form onSubmit={save}>
      <label>Lahan<select required name="farm">{farms.map(f => <option value={f._id} key={f._id}>{f.name}</option>)}</select></label>
      <label>Tanggal<input name="day" type="date" required /></label>
      <label>Kegiatan<select name="activity">{choices(['Pengamatan','Tanam','Pemupukan','Irigasi','Panen'])}</select></label>
      <label>Metode irigasi<select name="irrigation">{choices(['Tadah hujan','Manual','Tetes','Saluran'])}</select></label>
      {fields.map(([name,label]) => <label key={name}>{label}<input type="number" name={name} min="0" max={name === 'moisture' ? 100 : 1e9} step="any" /></label>)}
      <label>Hasil uji hara<select name="nutrient">{choices(['Belum diuji','Rendah','Cukup','Tinggi'])}</select></label>
      <label>Catatan lapangan<input name="note" maxLength={800}/></label>
      <label><span><input className="check" name="pest" type="checkbox"/> Terlihat gejala hama atau penyakit</span></label>
      <button disabled={busy || !farms.length}>Simpan catatan</button>
    </form></details>
    <p role="status">{message}</p>
    <label>Laporan lahan<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Semua lahan</option>{farms.map(f=><option key={f._id} value={f._id}>{f.name}</option>)}</select></label>
    <details><summary>Estimasi hasil panen</summary>
      <label>Asumsi hasil dari riwayat panen (kg/ha)<input type="number" min="0" step="any" value={yieldRate} onChange={e=>setYieldRate(e.target.value)} /></label>
      {yieldRate !== '' && Number(yieldRate) >= 0 && <p>Luas {format(area)} ha × {format(Number(yieldRate))} kg/ha = perkiraan {format(area * Number(yieldRate))} kg. Gunakan luas lahan yang ditanami komoditas serupa.</p>}
    </details>
    {rows.length ? <><p>{fields.slice(1).map(([key,label])=>label+' '+format(rows.reduce((s,r)=>s+(r[key] ?? 0),0))).join(' · ')}</p>
    <button onClick={()=>downloadReport(rows)}>Unduh laporan CSV</button>
    <ul>{rows.map(r=><li key={r._id}><strong>{r.day} · {r.farmName}</strong><small>{r.activity} · {r.irrigation} · Hara {r.nutrient}</small>
    <small>{fields.filter(([key])=>r[key]!=null).map(([key,label])=>label+' '+format(r[key])).join(' · ')}</small>{r.note}
    {r.pest && <p>Gejala dilaporkan. Periksa area terdampak dan ajukan konsultasi sebelum memilih perlakuan.</p>}
    {r.nutrient === 'Rendah' && <p>Konfirmasi hasil uji tanah dengan penyuluh sebelum menentukan pemupukan.</p>}</li>)}</ul></> : <p>Belum ada catatan untuk laporan ini.</p>}
  </section>;
}

export function Services({ request, admin=false }) {
  const [bookings,setBookings] = useState([]);
  const [topics,setTopics] = useState([]);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  async function reload() {
    const [b,t] = await Promise.all([request('/bookings'),request('/forum')]);
    setBookings(b); setTopics(t);
  }
  useEffect(()=>{reload().catch(e=>setMessage(e.message));},[]);
  async function submit(event,path,method) {
    event.preventDefault();
    const form=event.currentTarget;
    const data=Object.fromEntries(new FormData(form));
    setBusy(true);
    try {
      await request(path,method,data);
      form.reset();
      await reload();
      setMessage('Perubahan tersimpan.');
    } catch(e) {setMessage(e.message);}
    finally {setBusy(false);}
  }
  return <section className="panel operations"><h2>Layanan dan komunitas</h2>
    <p role="status">{message}</p>
    <details><summary>{admin ? 'Kelola permintaan layanan' : 'Konsultasi dan sewa peralatan'}</summary>
    {!admin && <form onSubmit={e=>submit(e,'/bookings','POST')}>
      <label>Layanan<select name="service">{choices(['Konsultasi pertanian','Sewa peralatan'])}</select></label>
      <label>Tanggal yang diinginkan<input required type="date" name="day"/></label>
      <label>Pertanyaan atau kebutuhan<input required maxLength={800} name="question"/></label>
      <button disabled={busy}>Ajukan layanan</button></form>}
    {!bookings.length && <p>Belum ada permintaan.</p>}
    <ul>{bookings.map(b=><li key={b._id}><strong>{b.service} · {b.day}</strong><small>{b.owner?.name} · {b.status}</small><p>{b.question}</p>{b.answer && <p>Tanggapan pengelola: {b.answer}</p>}
    {['Diajukan','Dikonfirmasi'].includes(b.status) && <form onSubmit={e=>submit(e,'/bookings/'+b._id,'PATCH')}>
    {admin ? <><label>Tindakan<select name="status">{choices([b.status==='Diajukan'?'Dikonfirmasi':'Selesai','Dibatalkan'])}</select></label>
    <label>Tanggapan<input required maxLength={800} name="answer"/></label></> : <input type="hidden" name="status" value="Dibatalkan"/>}
    <button disabled={busy}>{admin?'Simpan tanggapan':'Batalkan permintaan'}</button></form>}</li>)}</ul></details>
    <details><summary>Forum petani</summary><form onSubmit={e=>submit(e,'/forum','POST')}>
    <label>Topik baru<input required name="body" maxLength={800}/></label><button disabled={busy}>Kirim topik</button></form>
    <ul>{topics.map(t=><li key={t._id}><strong>{t.author}</strong><p>{t.body}</p>{t.replies.map(r=><p key={r._id}>{r.author} · {r.body}</p>)}
    <form onSubmit={e=>submit(e,'/forum/'+t._id+'/replies','POST')}><label>Balasan<input required name="body" maxLength={800}/></label>
    <button disabled={busy}>Balas</button></form></li>)}</ul></details></section>;
}
