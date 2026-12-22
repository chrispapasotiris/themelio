//! Post-quantum: ML-KEM-768 (FIPS 203) για key establishment, ML-DSA-65 (FIPS 204)
//! για υπογραφές, X25519 ως hybrid κλασικό σκέλος. Ο συνδυασμός τους δίνει κλειδί
//! μέσω SHA-256(x25519 || mlkem) — αν σπάσει το ένα, το άλλο κρατάει.
use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine;
use ml_dsa::{
    Generate, KeyExport, KeyInit, Keypair, MlDsa65, Signature, SignatureEncoding, Signer,
    SigningKey, Verifier, VerifyingKey,
};
use ml_kem::{
    kem::{Decapsulate, Encapsulate},
    Kem, MlKem768, TryKeyInit,
};
use sha2::{Digest, Sha256};
use x25519_dalek::{PublicKey, StaticSecret};

fn b64e(b: &[u8]) -> String {
    B64.encode(b)
}
fn b64d(s: &str) -> Result<Vec<u8>, String> {
    B64.decode(s).map_err(|e| e.to_string())
}

pub fn kem_keygen() -> Result<String, String> {
    let (dk, ek) = MlKem768::generate_keypair();
    Ok(serde_json::json!({ "ek": b64e(ek.to_bytes().as_slice()), "dk": b64e(dk.to_bytes().as_slice()) }).to_string())
}
pub fn kem_encaps(ek_b64: &str) -> Result<String, String> {
    let bytes = b64d(ek_b64)?;
    let ek = ml_kem::EncapsulationKey768::new_from_slice(&bytes).map_err(|e| e.to_string())?;
    let (ct, ss) = ek.encapsulate();
    Ok(serde_json::json!({ "ct": b64e(ct.as_slice()), "ss": b64e(ss.as_slice()) }).to_string())
}
pub fn kem_decaps(dk_b64: &str, ct_b64: &str) -> Result<String, String> {
    let seed = b64d(dk_b64)?;
    let seed = ml_kem::Seed::try_from(seed.as_slice()).map_err(|e| e.to_string())?;
    let dk = ml_kem::DecapsulationKey768::from_seed(seed);
    let ct = b64d(ct_b64)?;
    let ct = ml_kem::ml_kem_768::Ciphertext::try_from(ct.as_slice()).map_err(|e| e.to_string())?;
    let ss = dk.decapsulate(&ct);
    Ok(b64e(ss.as_slice()))
}
pub fn x_keygen() -> Result<String, String> {
    let sk = StaticSecret::random_from_rng(rand_core::OsRng);
    let pk = PublicKey::from(&sk);
    Ok(serde_json::json!({ "sk": b64e(sk.as_bytes()), "pk": b64e(pk.as_bytes()) }).to_string())
}
pub fn x_dh(sk_b64: &str, pk_b64: &str) -> Result<String, String> {
    let sk_b = b64d(sk_b64)?;
    let sk_arr: [u8; 32] = sk_b.try_into().map_err(|_| "λάθος μήκος sk".to_string())?;
    let sk = StaticSecret::from(sk_arr);
    let pk_b = b64d(pk_b64)?;
    let pk_arr: [u8; 32] = pk_b.try_into().map_err(|_| "λάθος μήκος pk".to_string())?;
    let shared = sk.diffie_hellman(&PublicKey::from(pk_arr));
    Ok(b64e(shared.as_bytes()))
}
pub fn hybrid_key(x_shared_b64: &str, kem_ss_b64: &str) -> Result<String, String> {
    let x = b64d(x_shared_b64)?;
    let k = b64d(kem_ss_b64)?;
    let mut h = Sha256::new();
    h.update(&x);
    h.update(&k);
    Ok(b64e(&h.finalize()))
}
pub fn dsa_keygen() -> Result<String, String> {
    let sk = SigningKey::<MlDsa65>::generate();
    let vk = sk.verifying_key();
    Ok(serde_json::json!({ "sk": b64e(sk.to_bytes().as_slice()), "vk": b64e(vk.to_bytes().as_slice()) }).to_string())
}
pub fn dsa_sign(sk_b64: &str, msg: &[u8]) -> Result<String, String> {
    let b = b64d(sk_b64)?;
    let sk = SigningKey::<MlDsa65>::new_from_slice(&b).map_err(|e| e.to_string())?;
    Ok(b64e(sk.sign(msg).to_bytes().as_slice()))
}
pub fn dsa_verify(vk_b64: &str, msg: &[u8], sig_b64: &str) -> bool {
    let Ok(vb) = b64d(vk_b64) else { return false };
    let Ok(vk) = VerifyingKey::<MlDsa65>::new_from_slice(&vb) else {
        return false;
    };
    let Ok(sb) = b64d(sig_b64) else { return false };
    let Ok(enc) = ml_dsa::EncodedSignature::<MlDsa65>::try_from(sb.as_slice()) else {
        return false;
    };
    let Some(sig) = Signature::<MlDsa65>::decode(&enc) else {
        return false;
    };
    vk.verify(msg, &sig).is_ok()
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn kem_roundtrip() {
        let kp: serde_json::Value = serde_json::from_str(&kem_keygen().unwrap()).unwrap();
        let enc: serde_json::Value =
            serde_json::from_str(&kem_encaps(kp["ek"].as_str().unwrap()).unwrap()).unwrap();
        let ss = kem_decaps(kp["dk"].as_str().unwrap(), enc["ct"].as_str().unwrap()).unwrap();
        assert_eq!(ss, enc["ss"].as_str().unwrap());
    }
    #[test]
    fn dsa_sign_verify_tamper() {
        let kp: serde_json::Value = serde_json::from_str(&dsa_keygen().unwrap()).unwrap();
        let sk = kp["sk"].as_str().unwrap();
        let vk = kp["vk"].as_str().unwrap();
        let sig = dsa_sign(sk, b"intranet release").unwrap();
        assert!(dsa_verify(vk, b"intranet release", &sig));
        assert!(!dsa_verify(vk, b"intranet release!", &sig));
    }
    #[test]
    fn hybrid_deterministic() {
        let a = hybrid_key(&b64e(&[1u8; 32]), &b64e(&[2u8; 32])).unwrap();
        let b = hybrid_key(&b64e(&[1u8; 32]), &b64e(&[2u8; 32])).unwrap();
        assert_eq!(a, b);
        assert_ne!(a, hybrid_key(&b64e(&[2u8; 32]), &b64e(&[1u8; 32])).unwrap());
    }
}

/// Ετικέτα του κοινού v2. Κλειδωμένη με τον Δίαυλο — δεν αλλάζει.
pub const HYBRID_V2_LABEL: &[u8] = b"HYBRID-X25519-MLKEM768-v2";

/// SHA3-256 με u32 big-endian πρόθεμα μήκους σε ΚΑΘΕ μέρος, και στο label.
/// Δεσμεύει και τα δύο ciphertexts και τα τρία δημόσια στοιχεία της χειραψίας.
fn combine_v2(label: &[u8], parts: [&[u8]; 6]) -> Vec<u8> {
    use sha3::{Digest, Sha3_256};
    let mut h = Sha3_256::new();
    h.update((label.len() as u32).to_be_bytes());
    h.update(label);
    for p in parts {
        h.update((p.len() as u32).to_be_bytes());
        h.update(p);
    }
    h.finalize().to_vec()
}

/// Κοινός v2 combiner. Σειρά: ss_m, ss_x, ct_x, pk_x, ek_m, ct_m.
/// Slots ουδέτερα: ek_m/ct_x = παραλήπτης KEM, ct_m/pk_x = αποστολέας KEM. v1 αμετάβλητο.
pub fn hybrid_key_v2(
    ss_m_b64: &str,
    ss_x_b64: &str,
    ct_x_b64: &str,
    pk_x_b64: &str,
    ek_m_b64: &str,
    ct_m_b64: &str,
) -> Result<String, String> {
    let p = [
        b64d(ss_m_b64)?,
        b64d(ss_x_b64)?,
        b64d(ct_x_b64)?,
        b64d(pk_x_b64)?,
        b64d(ek_m_b64)?,
        b64d(ct_m_b64)?,
    ];
    Ok(b64e(&combine_v2(
        HYBRID_V2_LABEL,
        [&p[0], &p[1], &p[2], &p[3], &p[4], &p[5]],
    )))
}

#[cfg(test)]
mod v2_tests {
    use super::*;

    fn hex(b: &[u8]) -> String {
        b.iter().map(|x| format!("{x:02x}")).collect()
    }
    fn parts(fill: [u8; 6]) -> [Vec<u8>; 6] {
        const LEN: [usize; 6] = [32, 32, 32, 32, 1184, 1088];
        std::array::from_fn(|i| vec![fill[i]; LEN[i]])
    }
    fn call(p: &[Vec<u8>; 6]) -> String {
        hybrid_key_v2(
            &b64e(&p[0]),
            &b64e(&p[1]),
            &b64e(&p[2]),
            &b64e(&p[3]),
            &b64e(&p[4]),
            &b64e(&p[5]),
        )
        .unwrap()
    }
    fn out(p: &[Vec<u8>; 6]) -> String {
        hex(&b64d(&call(p)).unwrap())
    }

    /// Κλειδώνει το v1 για πάντα. Οποιαδήποτε αλλαγή του κόβει εδώ.
    #[test]
    fn v1_is_frozen() {
        let k = hybrid_key(&b64e(&[1u8; 32]), &b64e(&[2u8; 32])).unwrap();
        assert_eq!(
            hex(&b64d(&k).unwrap()),
            "f818afd37a6dc3bc92fb44731011277006db4efa6e9023cd7468c02335d22a4d"
        );
    }

    /// Τα τέσσερα κοινά KAT, επαληθευμένα από ανεξάρτητη υλοποίηση.
    #[test]
    fn kat_vectors() {
        assert_eq!(
            out(&parts([0, 0, 0, 0, 0, 0])),
            "e7960f19518d141032dbdcc98a7fc84948643d781c99e3dfffb0456bc754d3bf"
        );
        assert_eq!(
            out(&parts([1, 2, 3, 4, 5, 6])),
            "1fcb754e3cd4c0d3456912a372052e0cdece447a486151b75b9e67847b5fc4f1"
        );
        let mut s = parts([1, 2, 3, 4, 5, 6]);
        s.swap(0, 1);
        assert_eq!(
            out(&s),
            "33f897de3d6f59ab90f76fe74512bd71a32e928b94e8e726c77c74f4801cf1f7"
        );
        let mut m = parts([0, 0, 0, 0, 0, 0]);
        m[5][0] = 1;
        assert_eq!(
            out(&m),
            "418ad57b8029d5d139851575d451393757099de5de6a2949b6d0090eccfc13c1"
        );
    }

    /// Και τα έξι πεδία δεσμεύονται — συμπεριλαμβανομένου του ct_m.
    #[test]
    fn every_field_binds() {
        let base = parts([1, 2, 3, 4, 5, 6]);
        let want = call(&base);
        for (i, orig) in base.iter().enumerate() {
            let mut m = base.clone();
            m[i][0] = orig[0] ^ 0x80;
            assert_ne!(call(&m), want, "πεδίο {i} δεν δεσμεύεται");
        }
    }

    #[test]
    fn label_binds() {
        let p = parts([1, 2, 3, 4, 5, 6]);
        let r: [&[u8]; 6] = [&p[0], &p[1], &p[2], &p[3], &p[4], &p[5]];
        assert_ne!(
            combine_v2(HYBRID_V2_LABEL, r),
            combine_v2(b"HYBRID-X25519-MLKEM768-v3", r)
        );
    }

    /// Ίδια συνένωση, διαφορετικός διαχωρισμός -> διαφορετικό κλειδί.
    #[test]
    fn length_prefix_removes_ambiguity() {
        let a1 = vec![1u8; 16];
        let a2 = vec![1u8; 48];
        let b1 = vec![1u8; 48];
        let b2 = vec![1u8; 16];
        let e: Vec<u8> = Vec::new();
        assert_eq!([a1.as_slice(), &a2].concat(), [b1.as_slice(), &b2].concat());
        let pa: [&[u8]; 6] = [&a1, &a2, &e, &e, &e, &e];
        let pb: [&[u8]; 6] = [&b1, &b2, &e, &e, &e, &e];
        assert_ne!(
            combine_v2(HYBRID_V2_LABEL, pa),
            combine_v2(HYBRID_V2_LABEL, pb)
        );
    }
}
