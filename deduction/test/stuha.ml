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
  let d = depth proof and w = width proof in
  if d <> expected_depth || w <> expected_width then
    failwith
      (Printf.sprintf
         "[%s] Expected (depth=%d, width=%d), got (depth=%d, width=%d)"
         label expected_depth expected_width d w)

(* Úloha 5 (M5B-2026 / obdobně M7B-2026): Stuha na pomlázku
   - Na papírové ruličce je navinuta stuha delší než 9 m.
   - Bílý proužek 6 cm, červený proužek 6 cm, pravidelně se střídají.
   - Odstřihneme 170 cm stuhy na pomlázku.
   5.1 Kolik červených proužků je na odstřižené části? (28 celých proužků -> 14 červených)
   5.2 Kolik cm měří první necelý proužek na ruličce po odstřižení? (6 - 2 = 4 cm) *)
module Stuha = struct
  type k_delka and cm
  type e_delka = k_delka * cm measured

  type prouzky
  type e_prouzky = prouzky * counted

  type odstrizeno and prouzek and bily and cerveny and rulicka_prvni
  type barvy_parts = bily * (cerveny * unit)

  (* Axiomy ze zadání *)
  let delka_odstrizeno : (odstrizeno, e_delka) container proof =
    Axiom (PContainer { agent = "odstřiženo"; entity = ("délka", Measured "cm") })

  let delka_prouzku : (prouzek, e_delka) container proof =
    Axiom (PContainer { agent = "proužek"; entity = ("délka", Measured "cm") })

  let ratios_barvy : (prouzek, barvy_parts, prouzky) ratios proof =
    Axiom
      (PRatios
         {
           whole = "proužek";
           parts = "bílý" :: "červený" :: Nil;
           kind = "proužky";
         })

  let diff_necel_prouzek :
      ( prouzek,
        (odstrizeno, prouzek) rest_of,
        rulicka_prvni,
        e_delka )
      comp_diff
      proof =
    Axiom
      (PCompDiff
         {
           minuend = "proužek";
           subtrahend = "zbytek(odstřiženo / proužek)";
           diff = "rulička první proužek";
           entity = ("délka", Measured "cm");
         })

  (* Dělení odstřižené stuhy (170 cm) na celé proužky (po 6 cm) se zbytkem (2 cm) *)
  let quota_prouzku : (odstrizeno, prouzek, e_prouzky, e_delka) quota proof =
    DeriveQuota (delka_odstrizeno, delka_prouzku)

  (* 5.1: Počet celých proužků (28) -> poměr bílý : červený = 1 : 1 -> 14 červených *)
  let celkem_prouzku : (prouzek, e_prouzky) container proof =
    QuotaGroupCount quota_prouzku

  let cervene_prouzky : (cerveny, e_prouzky) container proof =
    FromRatios
      {
        ratios = ratios_barvy;
        known = celkem_prouzku;
        known_role = Whole;
        target_role = Part (Next Here);
      }

  (* 5.2: První necelý proužek na ruličce = délka proužku (6 cm) - odstřižený zbytek (2 cm) = 4 cm *)
  let zbytek_len : ((odstrizeno, prouzek) rest_of, e_delka) container proof =
    QuotaRemainder quota_prouzku

  let prvni_necel_prouzek : (rulicka_prvni, e_delka) container proof =
    delka_prouzku -- zbytek_len =: diff_necel_prouzek

  let run () =
    print_endline "=== 5.1 Počet červených proužků na pomlázku (14) ===";
    print_deduction_tree cervene_prouzky;
    assert_prop_str "Stuha.5.1" cervene_prouzky "C(červený, skupina)";
    assert_metrics "Stuha.5.1" cervene_prouzky ~expected_depth:3 ~expected_width:3;

    print_endline
      "=== 5.2 První necelý proužek na ruličce po odstřižení (4 cm) ===";
    print_deduction_tree prvni_necel_prouzek;
    assert_prop_str "Stuha.5.2" prvni_necel_prouzek
      "C(rulička první proužek, délka [cm])";
    assert_metrics "Stuha.5.2" prvni_necel_prouzek
      ~expected_depth:3 ~expected_width:4
end

let () =
  Stuha.run ();
  print_endline "All stuha (Task 5) tests passed!"
