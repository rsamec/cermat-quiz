open Deduction.Predicates
open Deduction.Witness
open Deduction.Rules
open Deduction.Rules.Syntax
open Deduction.Analyzer

(* --- Example 1: Workers & Trees Deduction Tree --- *)
module WorkersWork = struct
  type drevorubec and strom and den
  (* Dimenze stavu: dřevorubci (l1 -> l2) a stromy (s1 -> s2) *)
  type l1 and l2
  type s1 and s2

  let p2 : (l1 * s1, den * counted) container proof =
    Axiom (PContainer { agent = "hypoteticky"; entity = ("den", Counted) })

  let p3 : ('l * s1, strom * counted) container proof =
    Axiom (PContainer { agent = "hypoteticky"; entity = ("strom", Counted) })

  let p5 : ('l * s2, strom * counted) container proof =
    Axiom (PContainer { agent = "nově"; entity = ("strom", Counted) })

  let prop_drevorubec : (drevorubec, den, direct) proportion proof =
    Axiom (PProportion { k1 = "drevorubec"; k2 = "den"; inverse = false })

  let prop_strom : (strom, den, inverse) proportion proof =
    Axiom (PProportion { k1 = "strom"; k2 = "den"; inverse = true })

  let ratio_drevorubec : (l2 * 's, l1 * 's, drevorubec) comp_ratio proof =
    Axiom
      (PCompRatio
         { agent_a = "nově"; agent_b = "hypoteticky"; kind = "drevorubec" })

  let theorem : (l2 * s2, den * counted) container proof =
    let strom_more_days : (l1 * s2, den * counted) container proof =
      ApplyCompRatio (p2, (p5 // p3) <-- prop_strom)
    in
    ApplyCompRatio (strom_more_days, ratio_drevorubec --> prop_drevorubec)
end


let () =
  print_endline "=== 1. hádanka ===";
  print_deduction_tree WorkersWork.theorem
