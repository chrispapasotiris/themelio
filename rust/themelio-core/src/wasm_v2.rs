//! Additive v2 export. Ξεχωριστό module ώστε το παγωμένο wasm.rs να μην αγγιχτεί.
use crate::pq;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn pq_hybrid_key_v2(
    ss_m: &str,
    ss_x: &str,
    ct_x: &str,
    pk_x: &str,
    ek_m: &str,
    ct_m: &str,
) -> Result<String, JsValue> {
    pq::hybrid_key_v2(ss_m, ss_x, ct_x, pk_x, ek_m, ct_m).map_err(|e| JsValue::from_str(&e))
}
