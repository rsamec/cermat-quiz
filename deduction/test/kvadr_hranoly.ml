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

(* Úloha 5 (ctedu/2026-11-03):
   Kvádr o rozměrech 16 cm, 6 cm a 10 cm rozdělen dvěma svislými řezy
   na tři kolmé trojboké hranoly (dva menší shodné, jeden větší rovnoramenný).
   Entity sdružují dvojici (kind, unit_slot):
   (délka, cm measured), (obsah, cm2 measured), (objem, cm3 measured). *)
module Shared = struct
  type delka_a and sirka_a and vyska_a
  type maly_delsi_odvesna and prepona
  type maly_podstava and maly_objem
  type velky_podstava and dve_podstavy and bok_1 and bok_2 and dva_boky and povrch
  type k_delka and k_obsah and k_objem
  type cm and cm2 and cm3
  type e_delka = k_delka * cm measured
  type e_obsah = k_obsah * cm2 measured
  type e_objem = k_objem * cm3 measured

  let delka : (delka_a, e_delka) container proof =
    Axiom
      (PContainer { agent = "hranol, podstava"; entity = ("délka", Measured "cm") })

  let sirka : (sirka_a, e_delka) container proof =
    Axiom
      (PContainer { agent = "hranol, šířka"; entity = ("délka", Measured "cm") })

  let vyska : (vyska_a, e_delka) container proof =
    Axiom
      (PContainer { agent = "hranol, výška"; entity = ("délka", Measured "cm") })

  (* Polovina hrany 16 cm -> delší odvěsna menšího pravoúhlého trojúhelníku (8 cm) *)
  let maly_delsi_odvesna : (maly_delsi_odvesna, e_delka) container proof =
    let half_ratio : (delka_a, maly_delsi_odvesna, k_delka) ratio proof =
      Axiom
        (PRatio
           {
             whole = "hranol, podstava";
             part = "trojboký hranol,podstava,delší";
             kind = "délka";
           })
    in
    PartFromWhole (delka, half_ratio)
end

(* 5.1: Vypočtěte v cm^3 objem jednoho z menších trojbokých hranolů.
   (délka, cm) x (délka, cm) -> (obsah, cm2), poté (obsah, cm2) x (délka, cm) -> (objem, cm3). *)
module Task5_1 = struct
  open Shared

  let maly_podstava : (maly_podstava, e_obsah) container proof =
    let tri_area_expr : (maly_podstava, e_obsah) expr_formula proof =
      Axiom
        (PExprFormula
           {
             target = "trojboký hranol";
             entity = ("obsah", Measured "cm2");
             formula = Triangle_S;
           })
    in
    expr maly_delsi_odvesna ++ sirka =: tri_area_expr

  let maly_objem : (maly_objem, e_objem) container proof =
    let vol_expr : (maly_objem, e_objem) expr_formula proof =
      Axiom
        (PExprFormula
           {
             target = "trojboký hranol";
             entity = ("objem", Measured "cm3");
             formula = BaseArea_V;
           })
    in
    expr maly_podstava ++ vyska =: vol_expr

  let run () =
    print_endline "=== 5.1 Objem menšího trojbokého hranolu (240 cm^3) ===";
    print_deduction_tree maly_podstava;
    print_deduction_tree maly_objem;
    assert_prop_str "Task5_1.podstava" maly_podstava
      "C(trojboký hranol, obsah [cm2])";
    assert_metrics "Task5_1.podstava" maly_podstava
      ~expected_depth:2 ~expected_width:4;
    assert_prop_str "Task5_1.objem" maly_objem "C(trojboký hranol, objem [cm3])";
    assert_metrics "Task5_1.objem" maly_objem
      ~expected_depth:3 ~expected_width:6
end

(* 5.2: Vypočtěte v cm^2 povrch většího trojbokého hranolu (456 cm^2). *)
module Task5_2 = struct
  open Shared

  let bok_1 : (bok_1, e_obsah) container proof =
    let prod_bok_1 : (bok_1, e_obsah) product proof =
      Axiom
        (PProduct
           { whole = "trojboký hranol, bok"; entity = ("obsah", Measured "cm2") })
    in
    prod delka * vyska =: prod_bok_1

  type dve

  let velky_podstava : (velky_podstava * 'n, e_obsah) container proof =
    let tri_expr : (velky_podstava * 'n, e_obsah) expr_formula proof =
      Axiom
        (PExprFormula
           {
             target = "trojboký hranol, podstava";
             entity = ("obsah", Measured "cm2");
             formula = Triangle_S;
           })
    in
    expr delka ++ sirka =: tri_expr

  let dve_podstavy : (velky_podstava * dve, e_obsah) container proof =
    let scale_2x : (velky_podstava * dve, k_obsah) scale_factor proof =
      Axiom
        (PScaleFactor
           { agent = "trojboký hranol,2 x podstava"; kind = "obsah" })
    in
    Scale (velky_podstava, scale_2x)

  let prepona : (prepona, e_delka) container proof =
    let pyth_expr : (prepona, e_delka) expr_formula proof =
      Axiom
        (PExprFormula
           {
             target = "trojboký hranol,přepona";
             entity = ("délka", Measured "cm");
             formula = Pythagoras_c;
           })
    in
    expr maly_delsi_odvesna ++ sirka =: pyth_expr

  let bok_2 : (bok_2 * 'n, e_obsah) container proof =
    let prod_bok_2 : (bok_2 * 'n, e_obsah) product proof =
      Axiom
        (PProduct
           { whole = "trojboký hranol, bok"; entity = ("obsah", Measured "cm2") })
    in
    prod prepona * vyska =: prod_bok_2

  let dva_boky : (bok_2 * dve, e_obsah) container proof =
    let scale_2x : (bok_2 * dve, k_obsah) scale_factor proof =
      Axiom
        (PScaleFactor { agent = "trojboký hranol,2 x bok"; kind = "obsah" })
    in
    Scale (bok_2, scale_2x)

  let povrch : (povrch, e_obsah) container proof =
    let sum_spec : (povrch, e_obsah) sum proof =
      Axiom
        (PSum
           { whole = "trojboký hranol"; entity = ("obsah", Measured "cm2") })
    in
    sum bok_1 + dve_podstavy + dva_boky =: sum_spec

  let run () =
    print_endline "=== 5.2 Povrch většího trojbokého hranolu (456 cm^2) ===";
    print_deduction_tree povrch;
    assert_prop_str "Task5_2.podstava" velky_podstava
      "C(trojboký hranol, podstava, obsah [cm2])";
    assert_prop_str "Task5_2.prepona" prepona
      "C(trojboký hranol,přepona, délka [cm])";
    assert_prop_str "Task5_2.povrch" povrch "C(trojboký hranol, obsah [cm2])";
    assert_metrics "Task5_2.povrch" povrch ~expected_depth:5 ~expected_width:15
end

let () =
  Task5_1.run ();
  Task5_2.run ();
  print_endline "All kvadr_hranoly (Task 5) tests passed!"
