module Sol = struct
  open My_deduce.Predicates
  open My_deduce.Witness
  open My_deduce.Rules

  module Env = My_eval.Env
  module Eval = My_eval.Eval

  type kc = Kc
  type den = Den
  type cm = Cm

  let money : kc measured entity = ("peníze", Measured "Kč")
  let time : den measured entity = ("doba", Measured "den")
  let length : cm measured entity = ("délka stuhy", Measured "cm")

  let quantity entity agent = Axiom (PContainer { agent; entity })

  let difference entity ~minuend ~subtrahend ~diff =
    Axiom (PCompDiff { minuend; subtrahend; diff; entity })

  let sum_lengths whole x y =
    ApplySum (CCons (x, CCons (y, CNil)), Axiom (PSum { whole; entity = length }))

  let pocket_money () =
    let adam = "Adam: celé období utrácení" in
    let borek = "Bořek: celé období utrácení" in
    let first_days = "Prvních 12 dnů" in
    let adam_spent = "Adam: útrata za prvních 12 dnů" in
    let adam_left = "Adam: zbytek po 12 dnech" in
    let borek_left = "Bořek: zbytek po 12 dnech" in
    let adam_initial = quantity money adam in
    let borek_initial = quantity money borek in
    let adam_days = quantity time adam in
    let elapsed = quantity time first_days in
    let env =
      Env.empty
      |> Env.bind_int adam_initial 1000
      |> Env.bind_int adam_days 20
      |> Env.bind_int borek_initial 700
      |> Env.bind_int elapsed 12
    in
    let adam_daily = DeriveRate (adam_initial, adam_days) in
    let spent_by_adam = ApplyRate (elapsed, adam_daily) in
    let left_by_subtraction =
      DeriveCompDiff
        (adam_initial, spent_by_adam,
         difference money ~minuend:adam ~subtrahend:adam_spent ~diff:adam_left)
    in
    let days_remaining =
      DeriveCompDiff
        (adam_days, elapsed,
         difference time ~minuend:adam ~subtrahend:first_days ~diff:adam_left)
    in
    let left_by_remaining_days = ApplyRate (days_remaining, adam_daily) in
    let left_for_borek =
      EqualAgent<
        (left_by_subtraction,
         Axiom (PAgentEq { from_agent = adam_left; to_agent = borek_left; entity = money }))
    in
    let spent_by_borek =
      RecoverSubtrahend
        (borek_initial, left_for_borek,
         difference money ~minuend:borek ~subtrahend:first_days ~diff:borek_left)
    in
    let newspaper_price = DeriveRate (spent_by_borek, elapsed) in
    let days_by_price = ApplyRateInvert (borek_initial, newspaper_price) in
    let days_ratio =
      DirectProportion
        (DeriveCompRatio (borek_initial, spent_by_borek),
         Axiom (PProportion { k1 = fst money; k2 = fst time; inverse = false }))
    in
    let days_by_proportion = ApplyCompRatio (elapsed, days_ratio) in
    (env, Eval.Packed left_by_subtraction, Eval.Packed left_by_remaining_days,
     Eval.Packed days_by_price, Eval.Packed days_by_proportion)

  let ribbon () =
    let white_name = "Bílý proužek" in
    let red_name = "Červený proužek" in
    let cut_name = "Odstřižená stuha" in
    let pair_name = "Dvojice proužků s jedním červeným" in
    let white = quantity length white_name in
    let red = quantity length red_name in
    let cut = quantity length cut_name in
    let env =
      Env.empty
      |> Env.bind_int white 6
      |> Env.bind_int red 6
      |> Env.bind_int cut 170
    in
    (* Every complete white-red pair contributes one red stripe. The
       remaining prefix of the next pair lies within its white stripe. *)
    let pair = sum_lengths pair_name white red in
    let complete_pairs = QuotaGroupCount (DeriveQuota (cut, pair)) in
    let stripes_at_cut = DeriveQuota (cut, white) in
    let whole_stripes = QuotaGroupCount stripes_at_cut in
    let stripes_per_pair = QuotaGroupCount (DeriveQuota (pair, white)) in
    let reds_by_stripes = QuotaGroupCount (DeriveQuota (whole_stripes, stripes_per_pair)) in
    let remaining_name = "Zbytek prvního necelého proužku na ruličce" in
    let remaining_by_remainder =
      DeriveCompDiff
        (white, QuotaRemainder stripes_at_cut,
         difference length ~minuend:white_name
           ~subtrahend:"Odstřižená část necelého proužku" ~diff:remaining_name)
    in
    let pairs_length =
      ApplyProduct
        (ECons (complete_pairs, ECons (pair, ENil)),
         Axiom (PProduct { whole = "Délka celých dvojic"; entity = length }))
    in
    let boundary_name = "Konec bílého proužku za řezem" in
    let boundary = sum_lengths boundary_name pairs_length white in
    let remaining_by_boundary =
      DeriveCompDiff
        (boundary, cut,
         difference length ~minuend:boundary_name ~subtrahend:cut_name ~diff:remaining_name)
    in
    (env, Eval.Packed complete_pairs, Eval.Packed reds_by_stripes,
     Eval.Packed remaining_by_remainder, Eval.Packed remaining_by_boundary)
end

let solutions : (string * My_eval.Env.t * My_eval.Eval.packed_proof) list =
  let e4, a1, a2, b1, b2 = Sol.pocket_money () in
  let e5, c1, c2, d1, d2 = Sol.ribbon () in
  [ ("4.1", e4, a1); ("4.1", e4, a2);
    ("4.2", e4, b1); ("4.2", e4, b2);
    ("5.1", e5, c1); ("5.1", e5, c2);
    ("5.2", e5, d1); ("5.2", e5, d2) ]


    (* let () =
    List.iter
      (fun (label, env, tree) ->
        print_endline ("--- " ^ label ^ " ---");
        let result =
          My_eval.Eval.eval_packed ~strict:true env tree 
        in        
        match result.value with
        | Some v -> Printf.printf "%.12g" v
        | None -> print_endline "null")                      
      solutions; *)

    let () =
    List.iter
      (fun (label, _env, My_eval.Eval.Packed tree) ->
        print_endline ("--- " ^ label ^ " ---");
        My_deduce.Analyzer.print_deduction_tree tree)
      solutions