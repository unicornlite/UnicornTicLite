use super::*;

fn bx(k: &[u8; 4], p: &[u8]) -> Vec<u8> { make_box(*k, p) }
fn cat(parts: &[Vec<u8>]) -> Vec<u8> { parts.concat() }
fn full(v: u8, rest: &[u8]) -> Vec<u8> { let mut x = vec![v, 0, 0, 0]; x.extend(rest); x }
fn n32(v: u32) -> [u8; 4] { v.to_be_bytes() }

fn mvhd() -> Vec<u8> {
    let mut p = full(0, &cat(&[n32(111).to_vec(), n32(222).to_vec(), n32(600).to_vec(), n32(1200).to_vec()]));
    p.extend([0; 80]); bx(b"mvhd", &p)
}
fn tkhd(v1: bool) -> Vec<u8> {
    let p = if v1 {
        let mut p = full(1, &cat(&[111u64.to_be_bytes().to_vec(), 222u64.to_be_bytes().to_vec(),
            n32(1).to_vec(), n32(0).to_vec(), 1200u64.to_be_bytes().to_vec()]));
        p.extend([0; 60]); p
    } else {
        let mut p = full(0, &cat(&[n32(111).to_vec(), n32(222).to_vec(), n32(1).to_vec(), n32(0).to_vec(), n32(1200).to_vec()]));
        p.extend([0; 60]); p
    };
    bx(b"tkhd", &p)
}
fn mdhd(ts: u32) -> Vec<u8> {
    bx(b"mdhd", &full(0, &cat(&[n32(111).to_vec(), n32(222).to_vec(), n32(ts).to_vec(), n32(ts * 2).to_vec(), vec![0; 4]])))
}
fn hdlr(k: &[u8; 4]) -> Vec<u8> {
    let mut p = full(0, &n32(0)); p.extend(k); p.extend([0; 13]); bx(b"hdlr", &p)
}
fn stsd_video() -> Vec<u8> {
    let mut e = vec![0u8; 78];
    e[24..26].copy_from_slice(&1920u16.to_be_bytes()); // entry+32
    e[26..28].copy_from_slice(&1080u16.to_be_bytes());
    e[42..50].copy_from_slice(b"EncoderX"); // compressorname di entry+50
    let entry = bx(b"avc1", &e);
    bx(b"stsd", &full(0, &cat(&[n32(1).to_vec(), entry])))
}
fn stsd_audio() -> Vec<u8> {
    let mut e = vec![0u8; 28];
    e[16..18].copy_from_slice(&2u16.to_be_bytes()); // channelcount di entry+24
    bx(b"stsd", &full(0, &cat(&[n32(1).to_vec(), bx(b"mp4a", &e)])))
}
fn table(k: &[u8; 4], rows: &[&[u8]]) -> Vec<u8> {
    let mut p = full(0, &n32(rows.len() as u32));
    for r in rows { p.extend_from_slice(r); }
    bx(k, &p)
}

/// MP4 sintetis: ftyp, uuid sampah, mdat, moov(meta, mvhd, video, audio).
/// Media: 100 byte video (0xAA), lalu 6 sample audio 20 byte (0xBB).
fn sample_mp4(co64: bool, tkhd_v1: bool) -> (Vec<u8>, usize) {
    let ftyp = bx(b"ftyp", b"isom\0\0\0\0isomiso2");
    let uuid = bx(b"uuid", &[9; 20]);
    let mut media = vec![0xAA; 100];
    media.extend([0xBB; 120]);
    let mdat_payload = ftyp.len() + uuid.len() + 8;
    let offsets = |o: u64| if co64 {
        table(b"co64", &[&o.to_be_bytes()])
    } else {
        table(b"stco", &[&n32(o as u32)])
    };
    let stts_v = table(b"stts", &[&cat(&[n32(120).to_vec(), n32(500).to_vec()])]);
    let stsz_v = { let mut p = full(0, &cat(&[n32(0).to_vec(), n32(1).to_vec()])); p.extend(n32(100)); bx(b"stsz", &p) };
    let stsc1 = table(b"stsc", &[&cat(&[n32(1).to_vec(), n32(1).to_vec(), n32(1).to_vec()])]);
    let video = bx(b"trak", &cat(&[
        tkhd(tkhd_v1),
        bx(b"edts", &table(b"elst", &[&cat(&[n32(600).to_vec(), n32(0).to_vec(), n32(0x00010000).to_vec()])])),
        bx(b"mdia", &cat(&[mdhd(30000), hdlr(b"vide"),
            bx(b"minf", &bx(b"stbl", &cat(&[stsd_video(), stts_v, stsz_v, stsc1, offsets(mdat_payload as u64)])))])),
    ]));
    let stsz_a = { let mut p = full(0, &cat(&[n32(0).to_vec(), n32(6).to_vec()])); for _ in 0..6 { p.extend(n32(20)); } bx(b"stsz", &p) };
    let stsc6 = table(b"stsc", &[&cat(&[n32(1).to_vec(), n32(6).to_vec(), n32(1).to_vec()])]);
    let audio = bx(b"trak", &cat(&[
        tkhd(false),
        bx(b"mdia", &cat(&[mdhd(48000), hdlr(b"soun"),
            bx(b"minf", &bx(b"stbl", &cat(&[stsd_audio(), stsz_a, stsc6, offsets(mdat_payload as u64 + 100)])))])),
    ]));
    let moov = bx(b"moov", &cat(&[bx(b"meta", &[1; 12]), mvhd(), video, audio]));
    (cat(&[ftyp, uuid, bx(b"mdat", &media), moov]), mdat_payload)
}

fn top_kinds(d: &[u8]) -> Vec<[u8; 4]> { parse_boxes(d, 0, d.len()).unwrap().iter().map(|b| b.kind).collect() }

#[test]
fn faststart_1_1() {
    let (src, _) = sample_mp4(false, false);
    let (out, m) = patch(&src).unwrap();
    assert_eq!(top_kinds(&out), [*b"ftyp", *b"moov", *b"free", *b"mdat"]);
    let top = parse_boxes(&out, 0, out.len()).unwrap();
    assert_eq!(top[2].size, 8);
    let kids = children(&out, &top[1]).unwrap();
    assert!(find(&kids, b"meta").is_none(), "moov/meta harus dibuang");
    assert!(out.windows(14).any(|w| w == b"UnicornTicLite"), "tag encoder ada");
    // media: video utuh, 2 sample audio pertama utuh, 4 terakhir filler+nol
    let media = &out[top[3].payload()..top[3].end()];
    assert!(media[..100].iter().all(|&b| b == 0xAA));
    assert!(media[100..140].iter().all(|&b| b == 0xBB));
    for i in 0..4 {
        let s = &media[140 + i * 20..160 + i * 20];
        assert_eq!(&s[..15], &AAC_FILLER_STEREO);
        assert!(s[15..].iter().all(|&b| b == 0));
    }
    assert_eq!((m.width, m.height, m.duration_ms, m.fps_milli), (1920, 1080, 2000, 60000));
    assert_eq!(m.video_codec, "avc1"); assert_eq!(m.audio_codec, "mp4a");
    assert!(m.has_audio && m.audio_tail_patched);
    // timestamp + compressorname nol, timescale 1000
    let mv = find(&kids, b"mvhd").unwrap();
    assert!(out[mv.payload() + 4..mv.payload() + 12].iter().all(|&b| b == 0));
    assert_eq!(u32b(&out, mv.payload() + 12).unwrap(), 1000);
    assert!(!out.windows(8).any(|w| w == b"EncoderX"));
    // stco video menunjuk byte video pertama di posisi baru
    let trak = kids.iter().find(|b| &b.kind == b"trak").unwrap();
    let _ = trak;
    assert!(out.windows(4).any(|w| w == n32(top[3].payload() as u32)));
}

#[test]
fn co64_dan_tkhd_v1() {
    let (src, _) = sample_mp4(true, true);
    let (out, _) = patch(&src).unwrap();
    let top = parse_boxes(&out, 0, out.len()).unwrap();
    assert!(out.windows(8).any(|w| w == (top[3].payload() as u64).to_be_bytes()), "co64 digeser");
    // durasi tkhd v1: 1200/600 = 2 detik = 2000 sebagai u64 utuh
    let kids = children(&out, &top[1]).unwrap();
    let trak = kids.iter().find(|b| &b.kind == b"trak").unwrap();
    let tk = *find(&children(&out, trak).unwrap(), b"tkhd").unwrap();
    assert_eq!(u64b(&out, tk.payload() + 28).unwrap(), 2000);
    assert!(out[tk.payload() + 4..tk.payload() + 20].iter().all(|&b| b == 0));
}

#[test]
fn elst_diskalakan() {
    let (src, _) = sample_mp4(false, false);
    let (out, _) = patch(&src).unwrap();
    // segment 600 pada timescale 600 menjadi 1000
    let pos = out.windows(4).position(|w| w == b"elst").unwrap();
    assert_eq!(u32b(&out, pos + 4 + 8).unwrap(), 1000);
}

#[test]
fn fragmented_ditolak() {
    let (mut src, _) = sample_mp4(false, false);
    src.extend(bx(b"moof", &[0; 8]));
    assert!(patch(&src).unwrap_err().contains("fragmented"));
}

#[test]
fn rusak_ditolak() {
    let (src, _) = sample_mp4(false, false);
    assert!(patch(&src[..src.len() - 10]).is_err(), "terpotong");
    assert!(patch(b"bukan mp4 sama sekali, panjang cukup").is_err());
    assert!(patch(&[]).is_err());
    // chunk offset di luar mdat
    let (mut bad, payload) = sample_mp4(false, false);
    let needle = n32(payload as u32);
    let pos = bad.windows(4).rposition(|w| w == needle).unwrap();
    bad[pos..pos + 4].copy_from_slice(&n32(4));
    assert!(patch(&bad).unwrap_err().contains("luar mdat"));
}

#[test]
fn simpan_utuh_beda_dan_audio_utuh() {
    let (src, _) = sample_mp4(false, false);
    let (out, m) = patch_mode(&src, 1).unwrap();
    assert_eq!(top_kinds(&out), [*b"ftyp", *b"mdat", *b"moov"]);
    let top = parse_boxes(&out, 0, out.len()).unwrap();
    let media = &out[top[1].payload()..top[1].end()];
    assert!(media[..100].iter().all(|&b| b == 0xAA));
    assert!(media[100..].iter().all(|&b| b == 0xBB), "audio tidak disentuh");
    assert!(!m.audio_tail_patched);
    assert_eq!(m.duration_ms, 2000);
    let kids = children(&out, &top[2]).unwrap();
    let mv = find(&kids, b"mvhd").unwrap();
    assert_eq!(u32b(&out, mv.payload() + 12).unwrap(), 600, "jam film asli dipertahankan");
    assert!(out.windows(4).any(|w| w == n32(top[1].payload() as u32)), "offset mengikuti mdat");
    assert!(patch_mode(&src, 9).is_err());
}
