//! Γεννήτρια κοινού διανύσματος ΠΡΑΓΜΑΤΙΚΗΣ χειραψίας. ΜΟΝΟ για vectors.
//! Το encapsulate_deterministic είναι hazmat: ΠΟΤΕ σε διαδρομή παραγωγής.
//! Όλα τα seeds είναι δημόσια και καρφιτσωμένα — δεν είναι μυστικά.
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use ml_kem::kem::{Decapsulate, KeyExport};
use ml_kem::{DecapsulationKey768, Seed, B32};
use x25519_dalek::{PublicKey, StaticSecret};

fn hex(b: &[u8]) -> String {
    b.iter().map(|x| format!("{x:02x}")).collect()
}

fn main() {
    let sb: Vec<u8> = (0..64u8).collect();
    let dk = DecapsulationKey768::from_seed(Seed::try_from(sb.as_slice()).unwrap());
    let ek = dk.encapsulation_key();
    let ek_b = ek.to_bytes();
    let m = B32::try_from([0xA5u8; 32].as_slice()).unwrap();
    let (ct_m, ss_m) = ek.encapsulate_deterministic(&m);
    let ss_m2 = dk.decapsulate(&ct_m);
    assert_eq!(ss_m.as_slice(), ss_m2.as_slice(), "encaps != decaps");

    let sk_s = StaticSecret::from([0x11u8; 32]);
    let pk_s = PublicKey::from(&sk_s);
    let sk_r = StaticSecret::from([0x22u8; 32]);
    let pk_r = PublicKey::from(&sk_r);
    let ss_x = sk_s.diffie_hellman(&pk_r);
    assert_eq!(
        ss_x.as_bytes(),
        sk_r.diffie_hellman(&pk_s).as_bytes(),
        "DH ασυμμετρο"
    );

    let b = |x: &[u8]| B64.encode(x);
    let key = intranet_core::pq::hybrid_key_v2(
        &b(ss_m.as_slice()),
        &b(ss_x.as_bytes()),
        &b(pk_r.as_bytes()),
        &b(pk_s.as_bytes()),
        &b(ek_b.as_slice()),
        &b(ct_m.as_slice()),
    )
    .unwrap();

    println!(
        "{}",
        serde_json::json!({
          "purpose": "κοινό διάνυσμα ΠΡΑΓΜΑΤΙΚΗΣ χειραψίας — ελέγχει και την ανάθεση ρόλων",
          "generator": "cargo run --release --locked -p themelio-core --bin katgen",
          "seeds_public_not_secret": {
            "mlkem_recipient_seed": hex(&sb), "encapsulation_m": hex(&[0xA5u8;32]),
            "x25519_sender_sk": hex(&[0x11u8;32]), "x25519_recipient_sk": hex(&[0x22u8;32])
          },
          "roles": { "ek_m": "παραλήπτης KEM", "ct_x": "παραλήπτης KEM (στατικό)",
                     "ct_m": "αποστολέας KEM", "pk_x": "αποστολέας KEM (εφήμερο)" },
          "fields": {
            "ss_m": hex(ss_m.as_slice()), "ss_x": hex(ss_x.as_bytes()),
            "ct_x": hex(pk_r.as_bytes()), "pk_x": hex(pk_s.as_bytes()),
            "ek_m": hex(ek_b.as_slice()), "ct_m": hex(ct_m.as_slice())
          },
          "expected_key": hex(&B64.decode(key).unwrap()),
          "invariants": ["encaps ss_m == decaps ss_m", "DH και από τις δύο κατευθύνσεις"]
        })
    );
}
