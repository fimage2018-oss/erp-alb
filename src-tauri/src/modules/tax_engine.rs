use rust_decimal::Decimal;
use rust_decimal_macros::dec;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub enum PpnMode {
    Normal,
    Efektif,
}

#[derive(Debug, Deserialize)]
pub struct TaxInput {
    pub sell_price: Decimal,
    pub rent_price: Decimal,
    pub op_cost: Decimal,
    pub ppn_mode: PpnMode,
    pub subject_to_pph23: bool,
}

#[derive(Debug, Serialize, Clone)]
pub struct TaxResult {
    pub dpp: Decimal,
    pub ppn: Decimal,
    pub pph23: Decimal,
    pub total_invoice: Decimal,
    pub gross_margin: Decimal,
    pub net_profit: Decimal,
    pub margin_pct: Decimal,
}

impl TaxResult {
    pub fn calculate(input: &TaxInput) -> Self {
        let p = &input.sell_price;

        let (dpp, ppn) = match input.ppn_mode {
            PpnMode::Normal => {
                let dpp = *p;
                let ppn = (dpp * dec!(0.12)).round_dp(0);
                (dpp, ppn)
            }
            PpnMode::Efektif => {
                // DPP = sell_price * (11/12)
                let dpp = (*p * dec!(11) / dec!(12)).round_dp(0);
                let ppn = (*p * dec!(1) / dec!(12)).round_dp(0);
                (dpp, ppn)
            }
        };

        let pph23 = if input.subject_to_pph23 {
            (dpp * dec!(0.02)).round_dp(0)
        } else {
            dec!(0)
        };

        let total_invoice = dpp + ppn;
        let gross_margin = dpp - input.rent_price - input.op_cost;
        let net_profit = gross_margin - pph23;
        
        let margin_pct = if dpp > dec!(0) {
            (net_profit / dpp * dec!(100)).round_dp(2)
        } else {
            dec!(0)
        };

        Self {
            dpp,
            ppn,
            pph23,
            total_invoice,
            gross_margin,
            net_profit,
            margin_pct,
        }
    }
}
