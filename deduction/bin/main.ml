open Deduction.Predicates
open Deduction.Witness
open Deduction.Rules
open Deduction.Rules.Syntax
open Deduction.Analyzer

(* --- Example 1: Chicken & Egg Deduction Tree --- *)
module ChickenEgg = struct
  type slepice and den and vejce
  type s1 and s2
  type d1 and d2

  let p1 : (s1 * 'd, slepice * counted) container proof =
    Axiom (PContainer { agent = "původně"; entity = ("slepice", Counted) })

  let p2 : ('s * d1, den * counted) container proof =
    Axiom (PContainer { agent = "původně"; entity = ("den", Counted) })

  let p3 : (s1 * d1, vejce * counted) container proof =
    Axiom (PContainer { agent = "původně"; entity = ("vejce", Counted) })

  let p4 : (s2 * 'd, slepice * counted) container proof =
    Axiom (PContainer { agent = "nově"; entity = ("slepice", Counted) })

  let p5 : ('s * d2, den * counted) container proof =
    Axiom
      (PContainer { agent = "nově_delší_období"; entity = ("den", Counted) })

  let prop_hens : (slepice, vejce, direct) proportion proof =
    Axiom (PProportion { k1 = "slepice"; k2 = "vejce"; inverse = false })

  let prop_days : (den, vejce, direct) proportion proof =
    Axiom (PProportion { k1 = "den"; k2 = "vejce"; inverse = false })

  (* 5. The Claim (Theorem Type) and Proof Term (Deduction Tree) *)
  let chicken_egg_theorem : (s2 * d2, vejce * counted) container proof =
    let hen_ratio = DeriveCompRatio (p4, p1) in
    let egg_ratio_from_hens = DirectProportion (hen_ratio, prop_hens) in
    let eggs_more_hens : (s2 * d1, vejce * counted) container proof =
      ApplyCompRatio (p3, egg_ratio_from_hens)
    in
    let day_ratio = DeriveCompRatio (p5, p2) in
    let egg_ratio_from_days = DirectProportion (day_ratio, prop_days) in
    ApplyCompRatio (eggs_more_hens, egg_ratio_from_days)

  let theorem : (s2 * d2, vejce * counted) container proof =
    let eggs_more_hens : (s2 * d1, vejce * counted) container proof =
      ApplyCompRatio (p3, (p4 // p1) --> prop_hens)
    in
    ApplyCompRatio (eggs_more_hens, (p5 // p2) --> prop_days)
end

(* --- Example 2: 4-Part Budget Ratio (N-ary RATIOS) --- *)
module Budget = struct
  type rozpocet and bydleni and jidlo and doprava and zabava
  type penize and koruny

  type w = rozpocet
  type parts = bydleni * (jidlo * (doprava * (zabava * unit)))

  let ratios : (w, parts, penize) ratios proof =
    Axiom
      (PRatios
         {
           whole = "rozpočet";
           parts = "bydlení" :: "jídlo" :: "doprava" :: "zábava" :: Nil;
           kind = "peníze";
         })

  let jidlo : (jidlo, w, parts) ratio_role = Part (Next Here)
  let zabava : (zabava, w, parts) ratio_role = Part (Next (Next (Next Here)))

  let food : (jidlo, penize * koruny measured) container proof =
    Axiom
      (PContainer { agent = "jídlo"; entity = ("peníze", Measured "Kč") })

  let entertainment : (zabava, penize * koruny measured) container proof =
    FromRatios
      { ratios; known = food; known_role = jidlo; target_role = zabava }
end

let () =
  print_endline "=== 1. Slepičí hádanka ===";
  print_deduction_tree ChickenEgg.theorem;
  print_endline "=== 2. Rozpočet (4 části) ===";
  print_deduction_tree Budget.entertainment
