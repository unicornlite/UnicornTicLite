//! UnicornTicLite MP4 core. Implementasi sendiri dari spesifikasi fungsional.
//!
//! Keluaran: ftyp asli + moov + free 8 byte + mdat. Box tingkat atas lain dan
//! child meta langsung di bawah moov dibuang, timestamp dan compressorname
//! video pertama dinolkan, timescale film menjadi 1000, tag encoder
//! UnicornTicLite ditambahkan, chunk offset digeser, dan 4 sample terakhir
//! track audio AAC pertama ditimpa filler silence 15 byte lalu nol.
//! Frame video dan sample table tidak diubah.

pub const MAX_SIZE: usize = 256 * 1024 * 1024;
// Frame AAC-LC silence hasil encode sendiri, dipad ke 15 byte. Byte persis
// filler metode asal tidak ada di laporan, jadi ini bukan 1:1 byte-for-byte.
const AAC_FILLER_MONO: [u8; 15] = [0x01, 0x18, 0x20, 0x07, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const AAC_FILLER_STEREO: [u8; 15] = [0x21, 0x10, 0x04, 0x60, 0x8c, 0x1c, 0, 0, 0, 0, 0, 0, 0, 0, 0];

type R<T> = Result<T, String>;
fn err<T>(m: &str) -> R<T> { Err(m.to_string()) }

#[derive(Clone, Copy, Debug)]
struct Bx { start: usize, size: usize, header: usize, kind: [u8; 4] }
impl Bx {
    fn payload(&self) -> usize { self.start + self.header }
    fn end(&self) -> usize { self.start + self.size }
}

fn u16b(d: &[u8], o: usize) -> R<u16> {
    d.get(o..o + 2).map(|s| u16::from_be_bytes([s[0], s[1]])).ok_or_else(|| "File terpotong atau rusak.".into())
}
fn u32b(d: &[u8], o: usize) -> R<u32> {
    d.get(o..o + 4).map(|s| u32::from_be_bytes([s[0], s[1], s[2], s[3]])).ok_or_else(|| "File terpotong atau rusak.".into())
}
fn u64b(d: &[u8], o: usize) -> R<u64> {
    let s = d.get(o..o + 8).ok_or("File terpotong atau rusak.")?;
    Ok(u64::from_be_bytes(s.try_into().unwrap()))
}
fn put32(d: &mut [u8], o: usize, v: u32) { d[o..o + 4].copy_from_slice(&v.to_be_bytes()); }
fn put64(d: &mut [u8], o: usize, v: u64) { d[o..o + 8].copy_from_slice(&v.to_be_bytes()); }

fn parse_boxes(d: &[u8], mut pos: usize, end: usize) -> R<Vec<Bx>> {
    let mut out = Vec::new();
    while pos < end {
        if end - pos < 8 { return err("Struktur MP4 rusak: ada sisa byte yang tidak membentuk box."); }
        let size32 = u32b(d, pos)?;
        let kind: [u8; 4] = d[pos + 4..pos + 8].try_into().unwrap();
        let (size, header) = match size32 {
            0 => (end - pos, 8),
            1 => {
                let s = u64b(d, pos + 8)?;
                (usize::try_from(s).map_err(|_| "Ukuran box MP4 terlalu besar.")?, 16)
            }
            s => (s as usize, 8),
        };
        if size < header || size > end - pos {
            return err("Struktur MP4 rusak: ukuran box melebihi file.");
        }
        out.push(Bx { start: pos, size, header, kind });
        pos += size;
    }
    Ok(out)
}
fn find<'a>(boxes: &'a [Bx], kind: &[u8; 4]) -> Option<&'a Bx> { boxes.iter().find(|b| &b.kind == kind) }
fn children(d: &[u8], b: &Bx) -> R<Vec<Bx>> { parse_boxes(d, b.payload(), b.end()) }

fn scale(v: u64, old: u32, target: u32) -> R<u64> {
    let v = (v as u128 * target as u128 + (old as u128) / 2) / old as u128;
    u64::try_from(v).map_err(|_| "Durasi MP4 terlalu besar.".to_string())
}
fn scale32(v: u32, old: u32, target: u32) -> R<u32> {
    u32::try_from(scale(v as u64, old, target)?).map_err(|_| "Durasi MP4 terlalu besar untuk field 32-bit.".to_string())
}

/// Nolkan creation/modification pada full box mvhd/tkhd/mdhd, kembalikan versi.
fn zero_times(d: &mut [u8], b: &Bx) -> R<u8> {
    let p = b.payload();
    let v = *d.get(p).ok_or("File terpotong atau rusak.")?;
    match v {
        0 => { if b.size < b.header + 12 { return err("Box waktu MP4 terlalu pendek."); } d[p + 4..p + 12].fill(0); }
        1 => { if b.size < b.header + 20 { return err("Box waktu MP4 terlalu pendek."); } d[p + 4..p + 20].fill(0); }
        _ => return err("Versi box waktu MP4 tidak dikenal."),
    }
    Ok(v)
}

#[derive(Default, Debug, Clone)]
pub struct Metadata {
    pub width: u32, pub height: u32, pub duration_ms: u64,
    pub video_codec: String, pub audio_codec: String,
    pub fps_milli: u64, pub has_audio: bool, pub audio_tail_patched: bool,
}
impl Metadata {
    fn json(&self) -> String {
        format!("{{\"width\":{},\"height\":{},\"durationMs\":{},\"videoCodec\":\"{}\",\"audioCodec\":\"{}\",\"fpsMilli\":{},\"hasAudio\":{},\"audioTailPatched\":{}}}",
            self.width, self.height, self.duration_ms, self.video_codec, self.audio_codec,
            self.fps_milli, self.has_audio, self.audio_tail_patched)
    }
}
fn codec_name(k: &[u8; 4]) -> String {
    k.iter().map(|&c| if c.is_ascii_alphanumeric() { c as char } else { '?' }).collect()
}

struct Track {
    kind: [u8; 4],
    codec: [u8; 4],
    offset_boxes: Vec<Bx>, // relatif ke vec trak
    chunk_offsets: Vec<u64>,
    sample_sizes: Vec<u32>,
    stsc: Vec<(u32, u32)>,
    width: u32, height: u32, fps_milli: u64, channels: u16,
}

/// Baca dan normalisasi satu trak di tempat (selain chunk offset).
fn process_track(t: &mut [u8], old_ts: u32, target_ts: u32, first_video_done: &mut bool) -> R<Track> {
    let root = Bx { start: 0, size: t.len(), header: if u32b(t, 0)? == 1 { 16 } else { 8 }, kind: *b"trak" };
    let kids = children(t, &root)?;
    if let Some(tk) = find(&kids, b"tkhd") {
        let tk = *tk; let v = zero_times(t, &tk)?; let p = tk.payload();
        if v == 0 {
            if tk.size < tk.header + 24 { return err("Box tkhd terlalu pendek."); }
            let d = u32b(t, p + 20)?; put32(t, p + 20, scale32(d, old_ts, target_ts)?);
        } else {
            if tk.size < tk.header + 36 { return err("Box tkhd terlalu pendek."); }
            let d = u64b(t, p + 28)?; put64(t, p + 28, scale(d, old_ts, target_ts)?);
        }
    }
    if let Some(edts) = find(&kids, b"edts") {
        for el in children(t, edts)?.iter().filter(|b| &b.kind == b"elst") {
            let p = el.payload(); let v = *t.get(p).ok_or("File rusak.")?;
            let n = u32b(t, p + 4)? as usize;
            let step = if v == 1 { 20 } else if v == 0 { 12 } else { return err("Versi elst tidak dikenal."); };
            if p + 8 + n * step > el.end() { return err("Box elst rusak."); }
            for i in 0..n {
                let o = p + 8 + i * step;
                if v == 1 { let d = u64b(t, o)?; put64(t, o, scale(d, old_ts, target_ts)?); }
                else { let d = u32b(t, o)?; put32(t, o, scale32(d, old_ts, target_ts)?); }
            }
        }
    }
    let mdia = *find(&kids, b"mdia").ok_or("Track MP4 tidak punya mdia.")?;
    let mk = children(t, &mdia)?;
    let mdhd = *find(&mk, b"mdhd").ok_or("Track MP4 tidak punya mdhd.")?;
    let v = zero_times(t, &mdhd)?;
    let media_ts = u32b(t, mdhd.payload() + if v == 1 { 20 } else { 12 })?;
    let kind: [u8; 4] = match find(&mk, b"hdlr") {
        Some(h) if h.size >= h.header + 12 => t[h.payload() + 8..h.payload() + 12].try_into().unwrap(),
        _ => *b"????",
    };
    let stbl = find(&mk, b"minf").and_then(|m| children(t, m).ok())
        .and_then(|k| find(&k, b"stbl").copied())
        .ok_or("Track MP4 tidak punya tabel sample.")?;
    let sk = children(t, &stbl)?;

    let mut tr = Track { kind, codec: *b"????", offset_boxes: vec![], chunk_offsets: vec![],
        sample_sizes: vec![], stsc: vec![], width: 0, height: 0, fps_milli: 0, channels: 0 };

    if let Some(sd) = find(&sk, b"stsd") {
        let p = sd.payload();
        if u32b(t, p + 4)? > 0 && p + 16 <= sd.end() {
            let e = p + 8; let esize = u32b(t, e)? as usize;
            if esize >= 8 && e + esize <= sd.end() {
                tr.codec = t[e + 4..e + 8].try_into().unwrap();
                if &kind == b"soun" && esize >= 26 { tr.channels = u16b(t, e + 24)?; }
                if &kind == b"vide" && esize >= 36 {
                    tr.width = u16b(t, e + 32)? as u32;
                    tr.height = u16b(t, e + 34)? as u32;
                    if !*first_video_done && esize >= 82 {
                        t[e + 50..e + 82].fill(0);
                        *first_video_done = true;
                    }
                }
            }
        }
    }
    if let Some(st) = find(&sk, b"stts") {
        let p = st.payload(); let n = u32b(t, p + 4)? as usize;
        if p + 8 + n * 8 > st.end() { return err("Box stts rusak."); }
        let (mut samples, mut units) = (0u128, 0u128);
        for i in 0..n {
            let c = u32b(t, p + 8 + i * 8)? as u128;
            samples += c; units += c * u32b(t, p + 12 + i * 8)? as u128;
        }
        if units > 0 && media_ts > 0 {
            tr.fps_milli = (samples * media_ts as u128 * 1000 / units) as u64;
        }
    }
    if let Some(sz) = find(&sk, b"stsz") {
        let p = sz.payload(); let fixed = u32b(t, p + 4)?; let n = u32b(t, p + 8)? as usize;
        if n > 10_000_000 { return err("Jumlah sample MP4 tidak masuk akal."); }
        if fixed > 0 { tr.sample_sizes = vec![fixed; n]; }
        else {
            if p + 12 + n * 4 > sz.end() { return err("Box stsz rusak."); }
            tr.sample_sizes = (0..n).map(|i| u32b(t, p + 12 + i * 4)).collect::<R<_>>()?;
        }
    }
    if let Some(sc) = find(&sk, b"stsc") {
        let p = sc.payload(); let n = u32b(t, p + 4)? as usize;
        if p + 8 + n * 12 > sc.end() { return err("Box stsc rusak."); }
        tr.stsc = (0..n).map(|i| Ok((u32b(t, p + 8 + i * 12)?, u32b(t, p + 12 + i * 12)?))).collect::<R<_>>()?;
    }
    for name in [b"stco", b"co64"] {
        if let Some(b) = find(&sk, name) {
            let p = b.payload(); let n = u32b(t, p + 4)? as usize;
            let step = if name == b"co64" { 8 } else { 4 };
            if p + 8 + n * step > b.end() { return err("Tabel chunk offset rusak."); }
            tr.chunk_offsets = (0..n).map(|i| if step == 8 { u64b(t, p + 8 + i * 8) } else { Ok(u32b(t, p + 8 + i * 4)? as u64) }).collect::<R<_>>()?;
            tr.offset_boxes.push(*b);
        }
    }
    if tr.offset_boxes.is_empty() { return err("Track MP4 tidak punya stco atau co64."); }
    Ok(tr)
}

fn shift_offsets(t: &mut [u8], tr: &Track, delta: i64) -> R<()> {
    for b in &tr.offset_boxes {
        let p = b.payload(); let n = u32b(t, p + 4)? as usize;
        for i in 0..n {
            let old = tr.chunk_offsets[i] as i64;
            let new = old.checked_add(delta).filter(|v| *v >= 0).ok_or("Chunk offset di luar jangkauan.")?;
            if &b.kind == b"co64" { put64(t, p + 8 + i * 8, new as u64); }
            else { put32(t, p + 8 + i * 4, u32::try_from(new).map_err(|_| "Chunk offset melebihi 32-bit.")?); }
        }
    }
    Ok(())
}

/// Offset absolut tiap sample, hanya bila tabelnya konsisten.
fn sample_offsets(tr: &Track) -> Option<Vec<u64>> {
    if tr.stsc.is_empty() || tr.chunk_offsets.is_empty() || tr.sample_sizes.is_empty() { return None; }

    let mut out = Vec::with_capacity(tr.sample_sizes.len());
    for (ci, &chunk) in tr.chunk_offsets.iter().enumerate() {
        let chunk_no = ci as u32 + 1;
        let per = tr.stsc.iter().rev().find(|(first, _)| *first <= chunk_no).map(|(_, p)| *p)? as usize;
        let mut pos = chunk;
        for _ in 0..per {
            let size = *tr.sample_sizes.get(out.len())?;
            out.push(pos);
            pos += size as u64;
        }
    }
    (out.len() == tr.sample_sizes.len()).then_some(out)
}

fn make_box(kind: [u8; 4], payload: &[u8]) -> Vec<u8> {
    let mut v = ((payload.len() + 8) as u32).to_be_bytes().to_vec();
    v.extend_from_slice(&kind); v.extend_from_slice(payload); v
}
fn encoder_tag() -> Vec<u8> {
    let mut data = 1u32.to_be_bytes().to_vec(); // UTF-8
    data.extend_from_slice(&0u32.to_be_bytes());
    data.extend_from_slice(b"UnicornTicLite");
    let ilst = make_box(*b"ilst", &make_box([0xa9, b't', b'o', b'o'], &make_box(*b"data", &data)));
    let mut hdlr_p = vec![0u8; 8];
    hdlr_p.extend_from_slice(b"mdir"); hdlr_p.extend_from_slice(b"appl"); hdlr_p.extend_from_slice(&[0; 8]);
    let mut meta_p = vec![0u8; 4];
    meta_p.extend(make_box(*b"hdlr", &hdlr_p)); meta_p.extend(ilst);
    make_box(*b"udta", &make_box(*b"meta", &meta_p))
}

pub fn patch(data: &[u8]) -> R<(Vec<u8>, Metadata)> { patch_mode(data, 0) }

/// Mode 0 "Buka Cepat": indeks di depan, jam film 1000, ekor AAC senyap.
/// Mode 1 "Simpan Utuh": indeks di belakang, jam film asli, audio tidak disentuh.
pub fn patch_mode(data: &[u8], mode: u8) -> R<(Vec<u8>, Metadata)> {
    if mode > 1 { return err("Cara penyiapan tidak dikenal."); }
    if data.len() > MAX_SIZE {
        return err("File lebih dari 256 MB. Batas ini supaya tab HP tidak kehabisan memori.");
    }
    if data.len() < 16 { return err("File terlalu kecil untuk MP4."); }
    let top = parse_boxes(data, 0, data.len())?;
    if top.iter().any(|b| [&b"moof"[..], b"sidx", b"mfra"].contains(&&b.kind[..])) {
        return err("Ini fragmented MP4 (moof/sidx/mfra). Ekspor ulang sebagai MP4 biasa dulu.");
    }
    let count = |k: &[u8; 4]| top.iter().filter(|b| &b.kind == k).count();
    if count(b"ftyp") != 1 || &top[0].kind != b"ftyp" { return err("Bukan MP4 yang valid: ftyp harus box pertama."); }
    if count(b"moov") != 1 { return err("MP4 harus punya tepat satu moov."); }
    if count(b"mdat") != 1 { return err("MP4 harus punya tepat satu mdat."); }
    let ftyp = top[0];
    let moov = *find(&top, b"moov").unwrap();
    let mdat = *find(&top, b"mdat").unwrap();

    let mut kids: Vec<Vec<u8>> = children(data, &moov)?.iter()
        .filter(|b| &b.kind != b"meta")
        .map(|b| data[b.start..b.end()].to_vec()).collect();
    let kind_of = |v: &[u8]| -> [u8; 4] { v[4..8].try_into().unwrap() };
    let mi = kids.iter().position(|v| &kind_of(v) == b"mvhd").ok_or("MP4 tidak punya mvhd.")?;

    let mut meta = Metadata::default();
    let old_ts; let target_ts;
    {
        let m = &mut kids[mi];
        let b = Bx { start: 0, size: m.len(), header: if u32b(m, 0)? == 1 { 16 } else { 8 }, kind: *b"mvhd" };
        let v = zero_times(m, &b)?; let p = b.payload();
        let (ts_o, dur_o) = if v == 1 { (p + 20, p + 24) } else { (p + 12, p + 16) };
        old_ts = u32b(m, ts_o)?;
        if old_ts == 0 { return err("Timescale film MP4 nol."); }
        target_ts = if mode == 0 { 1000 } else { old_ts };
        put32(m, ts_o, target_ts);
        if v == 1 {
            let raw = u64b(m, dur_o)?;
            put64(m, dur_o, scale(raw, old_ts, target_ts)?);
            meta.duration_ms = scale(raw, old_ts, 1000)?;
        } else {
            let raw = u32b(m, dur_o)?;
            put32(m, dur_o, scale32(raw, old_ts, target_ts)?);
            meta.duration_ms = scale(raw as u64, old_ts, 1000)?;
        }
    }

    let mut tracks: Vec<(usize, Track)> = Vec::new();
    let mut first_video_done = false;
    for i in 0..kids.len() {
        if &kind_of(&kids[i]) == b"trak" {
            let tr = process_track(&mut kids[i], old_ts, target_ts, &mut first_video_done)?;
            for &o in &tr.chunk_offsets {
                if o < mdat.payload() as u64 || o >= mdat.end() as u64 {
                    return err("Chunk offset MP4 menunjuk ke luar mdat. File rusak atau memakai data eksternal.");
                }
            }
            tracks.push((i, tr));
        }
    }
    if tracks.is_empty() { return err("MP4 tidak punya track."); }
    for (_, tr) in &tracks {
        if &tr.kind == b"vide" && meta.video_codec.is_empty() {
            meta.width = tr.width; meta.height = tr.height;
            meta.video_codec = codec_name(&tr.codec); meta.fps_milli = tr.fps_milli;
        }
        if &tr.kind == b"soun" && !meta.has_audio {
            meta.has_audio = true; meta.audio_codec = codec_name(&tr.codec);
        }
    }

    kids.push(encoder_tag());
    let moov_size = 8 + kids.iter().map(|v| v.len()).sum::<usize>();
    let new_mdat_payload = if mode == 0 { ftyp.size + moov_size + 8 + mdat.header } else { ftyp.size + mdat.header };
    let delta = new_mdat_payload as i64 - mdat.payload() as i64;
    for (i, tr) in &tracks { shift_offsets(&mut kids[*i], tr, delta)?; }

    let mut media = data[mdat.payload()..mdat.end()].to_vec();
    if mode == 0 { if let Some((_, tr)) = tracks.iter().find(|(_, t)| &t.kind == b"soun") {
        let filler = match tr.channels { 1 => Some(&AAC_FILLER_MONO), 2 => Some(&AAC_FILLER_STEREO), _ => None };
        if &tr.codec == b"mp4a" && filler.is_some() {
            let filler = filler.unwrap();
            if let Some(offsets) = sample_offsets(tr) {
                let last: Vec<usize> = (offsets.len().saturating_sub(4)..offsets.len()).collect();
                let safe = last.iter().all(|&i| {
                    let o = offsets[i]; let s = tr.sample_sizes[i] as u64;
                    s > 0 && o >= mdat.payload() as u64 && o + s <= mdat.end() as u64
                });
                if safe && !last.is_empty() {
                    for i in last {
                        let o = (offsets[i] - mdat.payload() as u64) as usize;
                        let s = tr.sample_sizes[i] as usize;
                        media[o..o + s].fill(0);
                        let n = s.min(filler.len());
                        media[o..o + n].copy_from_slice(&filler[..n]);
                    }
                    meta.audio_tail_patched = true;
                }
            }
        }
    } }

    let mut head = data[mdat.start..mdat.payload()].to_vec();
    if u32b(&head, 0)? == 0 { put32(&mut head, 0, u32::try_from(mdat.size).map_err(|_| "mdat terlalu besar.")?); }
    let mut moov_out = (moov_size as u32).to_be_bytes().to_vec();
    moov_out.extend_from_slice(b"moov");
    for k in &kids { moov_out.extend_from_slice(k); }
    let mut out = Vec::with_capacity(ftyp.size + moov_size + 8 + mdat.size);
    out.extend_from_slice(&data[ftyp.start..ftyp.end()]);
    if mode == 0 {
        out.extend_from_slice(&moov_out);
        out.extend_from_slice(&8u32.to_be_bytes()); out.extend_from_slice(b"free");
        out.extend_from_slice(&head); out.extend_from_slice(&media);
    } else {
        out.extend_from_slice(&head); out.extend_from_slice(&media);
        out.extend_from_slice(&moov_out);
    }
    verify(&out, media.len(), mode, target_ts)?;
    Ok((out, meta))
}

fn verify(d: &[u8], media_len: usize, mode: u8, target_ts: u32) -> R<()> {
    let top = parse_boxes(d, 0, d.len())?;
    let kinds: Vec<_> = top.iter().map(|b| b.kind).collect();
    let want: Vec<[u8;4]> = if mode == 0 { vec![*b"ftyp", *b"moov", *b"free", *b"mdat"] } else { vec![*b"ftyp", *b"mdat", *b"moov"] };
    if kinds != want { return err("Verifikasi hasil gagal: urutan box salah."); }
    let md = find(&top, b"mdat").unwrap();
    if md.size - md.header != media_len { return err("Verifikasi hasil gagal: ukuran mdat berubah."); }
    let kids = children(d, find(&top, b"moov").unwrap())?;
    let mv = find(&kids, b"mvhd").ok_or("Verifikasi hasil gagal: mvhd hilang.")?;
    let v = d[mv.payload()];
    if u32b(d, mv.payload() + if v == 1 { 20 } else { 12 })? != target_ts {
        return err("Verifikasi hasil gagal: timescale tidak sesuai cara yang dipilih.");
    }
    Ok(())
}

// ABI manual kecil untuk WASM, tanpa wasm-bindgen.
static mut RESULT: Vec<u8> = Vec::new();
static mut META: Vec<u8> = Vec::new();
static mut ERROR: Vec<u8> = Vec::new();

#[no_mangle] pub extern "C" fn utl_alloc(len: u32) -> *mut u8 {
    let mut v = vec![0u8; len as usize];
    let p = v.as_mut_ptr(); std::mem::forget(v); p
}
#[no_mangle] pub unsafe extern "C" fn utl_dealloc(p: *mut u8, len: u32) {
    drop(Vec::from_raw_parts(p, len as usize, len as usize));
}
#[no_mangle] pub unsafe extern "C" fn utl_patch(p: *const u8, len: u32) -> i32 { utl_patch_mode(p, len, 0) }
#[no_mangle] pub unsafe extern "C" fn utl_patch_mode(p: *const u8, len: u32, mode: u32) -> i32 {
    let data = std::slice::from_raw_parts(p, len as usize);
    match patch_mode(data, mode as u8) {
        Ok((out, m)) => { RESULT = out; META = m.json().into_bytes(); ERROR = Vec::new(); 0 }
        Err(e) => { RESULT = Vec::new(); META = Vec::new(); ERROR = e.into_bytes(); 1 }
    }
}
#[no_mangle] pub extern "C" fn utl_result_ptr() -> *const u8 { unsafe { (*std::ptr::addr_of!(RESULT)).as_ptr() } }
#[no_mangle] pub extern "C" fn utl_result_len() -> u32 { unsafe { (*std::ptr::addr_of!(RESULT)).len() as u32 } }
#[no_mangle] pub extern "C" fn utl_meta_ptr() -> *const u8 { unsafe { (*std::ptr::addr_of!(META)).as_ptr() } }
#[no_mangle] pub extern "C" fn utl_meta_len() -> u32 { unsafe { (*std::ptr::addr_of!(META)).len() as u32 } }
#[no_mangle] pub extern "C" fn utl_error_ptr() -> *const u8 { unsafe { (*std::ptr::addr_of!(ERROR)).as_ptr() } }
#[no_mangle] pub extern "C" fn utl_error_len() -> u32 { unsafe { (*std::ptr::addr_of!(ERROR)).len() as u32 } }

#[cfg(test)]
mod tests;
