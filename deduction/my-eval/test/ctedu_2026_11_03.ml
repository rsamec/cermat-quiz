module Sol = struct
  open My_deduce.Predicates
  open My_deduce.Witness
  open My_deduce.Rules

  let places = ("parkovací místo pro osobní auto", Counted)

  let solve ~group ~cars_num ~cars_den =
    let capacity = Axiom (PContainer { agent = "Plné parkoviště"; entity = places }) in
    let bus_spaces = Axiom (PContainer { agent = "Jeden autobus"; entity = places }) in
    let one_car_space =
      Axiom (PContainer { agent = "Jedno osobní auto"; entity = places })
    in
    (* Normalizujeme obsazení na jeden autobus. Každé osobní auto zabírá
       jedno místo, takže poměr počtů aut určuje i poměr jejich míst. *)
    let car_ratio =
      Axiom (PCompRatio {
        agent_a = "Osobní auta připadající na jeden autobus";
        agent_b = "Jedno osobní auto";
        kind = fst places;
      })
    in
    let car_spaces = ApplyCompRatio (one_car_space, car_ratio) in
    let group_spaces =
      ApplySum
        (CCons (bus_spaces, CCons (car_spaces, CNil)),
         Axiom (PSum { whole = group; entity = places }))
    in
    let tree = QuotaGroupCount (DeriveQuota (capacity, group_spaces)) in
    let env =
      My_eval.Env.empty
      |> My_eval.Env.bind_int capacity 105
      |> My_eval.Env.bind_int bus_spaces 4
      |> My_eval.Env.bind_int one_car_space 1
      |> My_eval.Env.bind_rat car_ratio cars_num cars_den
    in
    (env, My_eval.Eval.Packed tree)
end

let solutions : (string * My_eval.Env.t * My_eval.Eval.packed_proof) list =
  (* V 7.1 připadá na každou skupinu právě jedno osobní auto. *)
  let env_7_1, tree_7_1 =
    Sol.solve ~group:"Skupina na jedno osobní auto" ~cars_num:1 ~cars_den:1
  in
  (* V 7.2 připadá na každou skupinu právě jeden autobus. *)
  let env_7_2, tree_7_2 =
    Sol.solve ~group:"Skupina na jeden autobus" ~cars_num:5 ~cars_den:4
  in
  [("7.1", env_7_1, tree_7_1); ("7.2", env_7_2, tree_7_2)]


  let () =
    List.iter
      (fun (label, env, tree) ->
        print_endline ("--- " ^ label ^ " ---");
        let result =
          My_eval.Eval.eval_packed ~strict:true env tree 
        in        
        match result.value with
        | Some v -> Printf.printf "%.12g" v
        | None -> print_endline "null")                      
      solutions;
  


  
  
