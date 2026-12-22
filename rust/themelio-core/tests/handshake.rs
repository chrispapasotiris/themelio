//! Επαληθεύει το καρφιτσωμένο διάνυσμα πραγματικής χειραψίας και τις invariants.
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use ml_kem::kem::{Decapsulate, KeyExport};
use ml_kem::{DecapsulationKey768, Seed, B32};
use x25519_dalek::{PublicKey, StaticSecret};

fn hex(b: &[u8]) -> String {
    b.iter().map(|x| format!("{x:02x}")).collect()
}

#[test]
fn handshake_vector_and_roles() {
    let doc: serde_json::Value =
        serde_json::from_str(include_str!("../../../rig/kat/handshake-v2.json")).unwrap();
    let s = &doc["seeds_public_not_secret"];
    let seed_bytes: Vec<u8> = (0..64u8).collect();
    assert_eq!(
        hex(&seed_bytes),
        s["mlkem_recipient_seed"].as_str().unwrap()
    );
    let dk = DecapsulationKey768::from_seed(Seed::try_from(seed_bytes.as_slice()).unwrap());
    let ek = dk.encapsulation_key();
    let ek_b = ek.to_bytes();
    let m = B32::try_from([0xA5u8; 32].as_slice()).unwrap();
    let (ct_m, ss_m) = ek.encapsulate_deterministic(&m);
    assert_eq!(ss_m.as_slice(), dk.decapsulate(&ct_m).as_slice());

    let sk_s = StaticSecret::from([0x11u8; 32]);
    let pk_s = PublicKey::from(&sk_s);
    let sk_r = StaticSecret::from([0x22u8; 32]);
    let pk_r = PublicKey::from(&sk_r);
    let ss_x = sk_s.diffie_hellman(&pk_r);
    assert_eq!(ss_x.as_bytes(), sk_r.diffie_hellman(&pk_s).as_bytes());

    let f = &doc["fields"];
    assert_eq!(hex(ss_m.as_slice()), f["ss_m"].as_str().unwrap());
    assert_eq!(hex(ss_x.as_bytes()), f["ss_x"].as_str().unwrap());
    assert_eq!(hex(pk_r.as_bytes()), f["ct_x"].as_str().unwrap());
    assert_eq!(hex(pk_s.as_bytes()), f["pk_x"].as_str().unwrap());
    assert_eq!(hex(ek_b.as_slice()), f["ek_m"].as_str().unwrap());
    assert_eq!(hex(ct_m.as_slice()), f["ct_m"].as_str().unwrap());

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
    assert_eq!(
        hex(&B64.decode(&key).unwrap()),
        doc["expected_key"].as_str().unwrap()
    );

    // Αντίστροφη ανάθεση πρέπει να ΔΙΝΕΙ ΑΛΛΟ κλειδί — αλλιώς ο έλεγχος είναι κενός.
    let swapped = intranet_core::pq::hybrid_key_v2(
        &b(ss_m.as_slice()),
        &b(ss_x.as_bytes()),
        &b(pk_s.as_bytes()),
        &b(pk_r.as_bytes()),
        &b(ek_b.as_slice()),
        &b(ct_m.as_slice()),
    )
    .unwrap();
    assert_ne!(swapped, key, "η ανάθεση ρόλων δεν δεσμεύεται");
}
