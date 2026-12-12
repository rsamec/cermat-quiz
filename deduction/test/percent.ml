open Deduction.Predicates
open Deduction.Witness
open Deduction.Rules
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

(* 15.1: Letos se na gymnázium přihlásilo 420 uchazečů, což je o 40 % více,
   než se jich přihlásilo loni. Kolik uchazečů se přihlásilo loni? [E] 300 *)
module Task15_1 = struct
  type letos and loni and uchazeci

  let letos : (letos, uchazeci * counted) container proof =
    Axiom (PContainer { agent = "letos"; entity = ("uchazečů", Counted) })

  (* letos je o 40 % více než loni => bezrozměrný poměr letos : loni = 140 % = 7/5 *)
  let letos_vs_loni : (letos, loni, uchazeci) comp_ratio proof =
    Axiom
      (PCompRatio { agent_a = "letos"; agent_b = "loni"; kind = "uchazečů" })

  let loni : (loni, uchazeci * counted) container proof =
    ApplyCompRatioInvert (letos, letos_vs_loni)

  let run () =
    print_endline "=== 15.1 Přihlášky na gymnázium (Volba [E]: 300) ===";
    print_deduction_tree loni;
    assert_prop_str "Task15_1" loni "C(loni, uchazečů)";
    assert_metrics "Task15_1" loni ~expected_depth:1 ~expected_width:2
end

(* 15.2: On-line kurzu českého jazyka se zúčastnilo 180 žáků, což je o 25 %
   méně, než se jich zúčastnilo on-line kurzu matematiky.
   Kolik žáků se zúčastnilo on-line kurzu matematiky? [B] 240 *)
module Task15_2 = struct
  type cestina and matika and zaci

  let cestina : (cestina, zaci * counted) container proof =
    Axiom (PContainer { agent = "čeština"; entity = ("žáci", Counted) })

  let cestina_vs_matika : (cestina, matika, zaci) comp_ratio proof =
    Axiom
      (PCompRatio { agent_a = "čeština"; agent_b = "matika"; kind = "žáci" })

  let matika : (matika, zaci * counted) container proof =
    ApplyCompRatioInvert (cestina, cestina_vs_matika)

  let run () =
    print_endline "=== 15.2 On-line kurzy (Volba [B]: 240) ===";
    print_deduction_tree matika;
    assert_prop_str "Task15_2" matika "C(matika, žáci)";
    assert_metrics "Task15_2" matika ~expected_depth:1 ~expected_width:2
end

(* 15.3: Včera navštívilo plavecký bazén celkem 680 dospělých, mezi nimiž
   bylo mužů o 30 % méně než žen. Kolik mužů navštívilo bazén? [D] 280 *)
module Task15_3 = struct
  type bazen and muzi and zeny and dospely
  type parts = muzi * (zeny * unit)

  let bazen : (bazen, dospely * counted) container proof =
    Axiom (PContainer { agent = "bazén"; entity = ("dospělý", Counted) })

  let muzi_a_zeny : (bazen, parts, dospely) ratios proof =
    Axiom
      (PRatios
         { whole = "bazén"; parts = "muži" :: "ženy" :: Nil; kind = "dospělý" })

  let muzi : (muzi, dospely * counted) container proof =
    FromRatios
      {
        ratios = muzi_a_zeny;
        known = bazen;
        known_role = Whole;
        target_role = Part Here;
      }

  let run () =
    print_endline "=== 15.3 Plavecký bazén (Volba [D]: 280) ===";
    print_deduction_tree muzi;
    assert_prop_str "Task15_3" muzi "C(muži, dospělý)";
    assert_metrics "Task15_3" muzi ~expected_depth:1 ~expected_width:2
end

let () =
  Task15_1.run ();
  Task15_2.run ();
  Task15_3.run ();
  print_endline "All percent (Task 15) tests passed!"
