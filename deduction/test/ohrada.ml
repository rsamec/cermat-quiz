open Deduction.Predicates
open Deduction.Witness
open Deduction.Rules
open Deduction.Rules.Syntax
open Deduction.Analyzer

let assert_prop_str label proof expected =
  let actual = format_conclusion proof in
  if actual <> expected then
    failwith
      (Printf.sprintf "[%s] Expected conclusion %S, got %S" label expected actual)

let assert_metrics label proof ~expected_depth ~expected_width =
  let d = depth proof in
  let w = width proof in
  if d <> expected_depth || w <> expected_width then
    failwith
      (Printf.sprintf
         "[%s] Expected (depth=%d, width=%d), got (depth=%d, width=%d)"
         label expected_depth expected_width d w)

(* Úloha 16 (M7B-2026): Výměna desek, prken a tyčí na stavbu ohrady.
   Všechny entity jsou počitatelné položky bez jednotky (counted):
   - 1 deska = 4 prkna
   - 2 prkna = 5 tyčí
   - 1 kus ohrady = 3 prkna + 2 tyče *)
module Shared = struct
  type deska and prkno and tyc and ohrada and dvojice_prken
  type e_deska = deska * counted
  type e_prkno = prkno * counted
  type e_tyc = tyc * counted
  type e_ohrada = ohrada * counted
  type e_dvojice_prken = dvojice_prken * counted
  type spotreba and prima and za_tyce

  let rate_prkno_per_deska : (spotreba, e_prkno, e_deska) rate proof =
    Axiom
      (PRate
         {
           agent = "spotřeba";
           entity = ("prkno", Counted);
           base_entity = ("deska", Counted);
         })

  let rate_tyc_per_prkno : (za_tyce, e_tyc, e_prkno) rate proof =
    Axiom
      (PRate
         {
           agent = "spotřeba výměnou za tyče";
           entity = ("tyč", Counted);
           base_entity = ("prkno", Counted);
         })

  let rate_prkno_per_dvojice :
      (za_tyce, e_prkno, e_dvojice_prken) rate proof =
    Axiom
      (PRate
         {
           agent = "spotřeba výměnou za tyče";
           entity = ("prkno", Counted);
           base_entity = ("dvojice prken", Counted);
         })

  let rate_prkno_per_ohrada : (prima, e_prkno, e_ohrada) rate proof =
    Axiom
      (PRate
         {
           agent = "přímá spotřeba";
           entity = ("prkno", Counted);
           base_entity = ("ohrada", Counted);
         })

  let rate_tyc_per_ohrada : (za_tyce, e_tyc, e_ohrada) rate proof =
    Axiom
      (PRate
         {
           agent = "spotřeba výměnou za tyče";
           entity = ("tyč", Counted);
           base_entity = ("ohrada", Counted);
         })

  let quota_5_tyci : (za_tyce, e_tyc) container proof =
    Axiom
      (PContainer
         { agent = "spotřeba výměnou za tyče"; entity = ("tyč", Counted) })

  let quota_4_prkna : (spotreba, e_prkno) container proof =
    Axiom (PContainer { agent = "spotřeba"; entity = ("prkno", Counted) })

  let sum_prken_spec : (spotreba, e_prkno) sum proof =
    Axiom (PSum { whole = "spotřeba"; entity = ("prkno", Counted) })

  let plan_for_fences (ohrad_prima : (prima, e_ohrada) container proof)
      (ohrad_tyce : (za_tyce, e_ohrada) container proof) =
    let prima_prkna : (prima, e_prkno) container proof =
      ApplyRate (ohrad_prima, rate_prkno_per_ohrada)
    in
    let potreba_tyci : (za_tyce, e_tyc) container proof =
      ApplyRate (ohrad_tyce, rate_tyc_per_ohrada)
    in
    let quota_tyce : (za_tyce, za_tyce, e_dvojice_prken, e_tyc) quota proof =
      DeriveQuota (potreba_tyci, quota_5_tyci)
    in
    let dvojice : (za_tyce, e_dvojice_prken) container proof =
      QuotaGroupCount quota_tyce
    in
    let prkna_za_tyce : (za_tyce, e_prkno) container proof =
      ApplyRate (dvojice, rate_prkno_per_dvojice)
    in
    let celkem_prken : (spotreba, e_prkno) container proof =
      sum prima_prkna + prkna_za_tyce =: sum_prken_spec
    in
    let quota_desky : (spotreba, spotreba, e_deska, e_prkno) quota proof =
      DeriveQuota (celkem_prken, quota_4_prkna)
    in
    (quota_desky, quota_tyce)
end

(* 16.1: Určete, kolik nejméně desek potřebujeme na 3 kusy ohrady. *)
module Task16_1 = struct
  open Shared

  let ohrad_3_prima : (prima, e_ohrada) container proof =
    Axiom (PContainer { agent = "přímá spotřeba"; entity = ("ohrada", Counted) })

  let ohrad_3_tyce : (za_tyce, e_ohrada) container proof =
    Axiom
      (PContainer
         { agent = "spotřeba výměnou za tyče"; entity = ("ohrada", Counted) })

  let desek_pro_3_ohrady : (spotreba, e_deska) container proof =
    let quota_desky, _ = plan_for_fences ohrad_3_prima ohrad_3_tyce in
    QuotaGroupCount quota_desky

  let run () =
    print_endline "=== 16.1 Nejméně desek na 3 kusy ohrady (4 desky) ===";
    print_deduction_tree desek_pro_3_ohrady;
    assert_prop_str "Task16_1" desek_pro_3_ohrady "C(spotřeba, skupina)";
    assert_metrics "Task16_1" desek_pro_3_ohrady
      ~expected_depth:7 ~expected_width:8
end

(* 16.2: Celkem 6 desek -> 0 prken, 3 tyče. *)
module Task16_2 = struct
  open Shared

  let ohrad_6_prima : (prima, e_ohrada) container proof =
    Axiom (PContainer { agent = "přímá spotřeba"; entity = ("ohrada", Counted) })

  let ohrad_6_tyce : (za_tyce, e_ohrada) container proof =
    Axiom
      (PContainer
         { agent = "spotřeba výměnou za tyče"; entity = ("ohrada", Counted) })

  let quota_desky, quota_tyce = plan_for_fences ohrad_6_prima ohrad_6_tyce

  let zbytek_prken : ((spotreba, spotreba) rest_of, e_prkno) container proof =
    QuotaRemainder quota_desky

  let zbytek_tyci : ((za_tyce, za_tyce) rest_of, e_tyc) container proof =
    QuotaRemainder quota_tyce

  let run () =
    print_endline "=== 16.2 Nepoužité zbytky ze 6 desek (0 prken, 3 tyče) ===";
    print_deduction_tree zbytek_prken;
    print_deduction_tree zbytek_tyci;
    assert_prop_str "Task16_2.prkna" zbytek_prken
      "C(zbytek(spotřeba), prkno)";
    assert_metrics "Task16_2.prkna" zbytek_prken ~expected_depth:7 ~expected_width:8;
    assert_prop_str "Task16_2.tyce" zbytek_tyci
      "C(zbytek(spotřeba výměnou za tyče), tyč)";
    assert_metrics "Task16_2.tyce" zbytek_tyci ~expected_depth:3 ~expected_width:3
end

(* 16.3: 19 desek -> nejvíce 20 ohrad. *)
module Task16_3 = struct
  open Shared

  let desek_19 : (spotreba, e_deska) container proof =
    Axiom (PContainer { agent = "spotřeba"; entity = ("deska", Counted) })

  let ohrada_1_prima : (prima, e_ohrada) container proof =
    Axiom (PContainer { agent = "přímá spotřeba"; entity = ("ohrada", Counted) })

  let ohrada_1_tyce : (za_tyce, e_ohrada) container proof =
    Axiom
      (PContainer
         { agent = "spotřeba výměnou za tyče"; entity = ("ohrada", Counted) })

  let ohrada_1_ref : (spotreba, e_ohrada) container proof =
    Axiom
      (PContainer
         { agent = "spotřeba společně na ohradu"; entity = ("ohrada", Counted) })

  let max_ohrad : (spotreba, e_ohrada) container proof =
    let prken_celkem : (spotreba, e_prkno) container proof =
      ApplyRate (desek_19, rate_prkno_per_deska)
    in
    let prima_prkna : (prima, e_prkno) container proof =
      ApplyRate (ohrada_1_prima, rate_prkno_per_ohrada)
    in
    let tyce_na_ohradu : (za_tyce, e_tyc) container proof =
      ApplyRate (ohrada_1_tyce, rate_tyc_per_ohrada)
    in
    let prkna_za_tyce : (za_tyce, e_prkno) container proof =
      ApplyRateInvert (tyce_na_ohradu, rate_tyc_per_prkno)
    in
    let prkna_na_1_ohradu : (spotreba, e_prkno) container proof =
      sum prima_prkna + prkna_za_tyce =: sum_prken_spec
    in
    let spolecny_rate : (spotreba, e_prkno, e_ohrada) rate proof =
      DeriveRate (prkna_na_1_ohradu, ohrada_1_ref)
    in
    ApplyRateInvert (prken_celkem, spolecny_rate)

  let run () =
    print_endline "=== 16.3 Nejvíce ohrad z 19 desek (20 ohrad) ===";
    print_deduction_tree max_ohrad;
    assert_prop_str "Task16_3" max_ohrad "C(spotřeba, ohrada)";
    assert_metrics "Task16_3" max_ohrad ~expected_depth:5 ~expected_width:9
end

let () =
  Task16_1.run ();
  Task16_2.run ();
  Task16_3.run ();
  print_endline "All ohrada (Task 16) tests passed!"
