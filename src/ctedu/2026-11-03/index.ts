import { cont, ctor, sum, contLength, dimensionEntity, evalFormulaAsCont, formulaRegistry, doubleProduct, halfProduct, pythagoras, triangleArea, proportion, compRatio, compPercent, ctorOption, compRelative, percent, ctorComplement, compRelativePercent, ctorDifference, ctorRate, ratios, nthPart, ctorComparePercent, ctorRatio } from "../../components/math";
import { createLazyMap, deduce, last } from "../../utils/deduce-utils";

export default createLazyMap({
    2: () => drevorubci(),
    5.1: () => rozdeleniKvadr().prvni,
    5.2: () => rozdeleniKvadr().druha,
    6.1: () => percentExample().dorty,
    6.2: () => percentExample().znamky,
    6.3: () => percentExample().sklad,
    7.1: () => letniTabor().prvni,
    7.2: () => letniTabor().druha,
    7.3: () => letniTabor().treti
})

function drevorubci() {
    const entity = "les"
    const entityTime = "doba"
    const entityOsoba = "dřevorubci"

    return {
        deductionTree: deduce(
            deduce(
                deduce(
                    deduce(
                        cont("nově", 1, entity),
                        cont("hypoteticky", 0.5, entity),
                        ctor("comp-ratio")
                    ),
                    proportion(false, [entity, entityTime])
                ),
                cont([["hypoteticky", entityOsoba].join(), "hypoteticky"], 14, entityTime)
            ),
            deduce(
                compRatio("nově", ["hypoteticky", entityOsoba].join(), 2),
                proportion(true, [entityOsoba, entityTime])
            )
        )
    }
}

function rozdeleniKvadr() {
    const dim = dimensionEntity();

    const delka = contLength(["hranol", "podstava"], 16)
    const sirka = contLength(["hranol", "šířka"], 6)
    const vyska = contLength(["hranol", "výška"], 10)

    const hranol = "trojboký hranol"

    const smallLargerSiteAgent = [hranol, 'podstava', 'delší'].join()
    const smallLargerSite = deduce(
        delka,
        ...halfProduct(smallLargerSiteAgent)
    )
    const smallSmallerSiteAgent = [hranol, 'podstava', 'kratší'].join()
    const smallSmallerSite = contLength(smallSmallerSiteAgent, 6)

    const podstava = deduce(
        delka,
        sirka,
        evalFormulaAsCont(formulaRegistry.surfaceArea.triangle, x => x.S, [hranol, 'podstava'], dim.area)
    )


    return {
        prvni: {
            deductionTree: deduce(
                deduce(
                    smallLargerSite,
                    smallSmallerSite,
                    evalFormulaAsCont(formulaRegistry.surfaceArea.triangle, x => x.S, hranol, dim.area)
                ),
                vyska,
                evalFormulaAsCont(formulaRegistry.volume.baseArea, x => x.V, hranol, dim.volume)
            )
        },
        druha: {
            deductionTree: deduce(
                deduce(
                    delka,
                    vyska,
                    evalFormulaAsCont(formulaRegistry.surfaceArea.rectangle, x => x.S, [hranol, "bok"], dim.area),
                ),
                deduce(
                    podstava,
                    ...doubleProduct([hranol, "2 x podstava"].join())
                ),
                deduce(
                    deduce(
                        deduce(
                            last(smallLargerSite),
                            smallSmallerSite,
                            pythagoras([hranol, "přepona"].join(), [smallSmallerSiteAgent, smallLargerSiteAgent])
                        ),
                        vyska,
                        evalFormulaAsCont(formulaRegistry.surfaceArea.rectangle, x => x.S, [hranol, "bok"], dim.area),
                    ),
                    ...doubleProduct([hranol, "2 x bok"].join())
                ),
                sum(hranol)
            )
        }
    }
}

function percentExample() {
    const entity = "dort"
    const entityZnamky = 'známky'

    return {
        dorty: {
            deductionTree: deduce(
                deduce(
                    deduce(
                        cont("leden", 200, entity),
                        compRelativePercent("únor", "leden", 10)
                    ),
                    compRelativePercent("březen", "únor", 10)
                ),
                ctorOption("F", "jiný výsledek")
            )
        },
        znamky: {
            deductionTree: deduce(
                deduce(
                    cont("Klára", 200, entityZnamky),
                    compRelative("Klára", "Aleš", -1 / 5),
                ),
                ctorOption("E", 250)
            )
        },
        sklad: {
            deductionTree: deduce(
                deduce(
                    deduce(
                        cont(["neprodáno", "sklad A"], 88, entityZnamky),
                        deduce(
                            percent("celkem", "prodáno", 20),
                            ctorComplement("neprodáno")
                        )
                    ),
                    ...doubleProduct("oba sklady")
                ),
                ctorOption("B", 220)
            )
        }
    }
}

function letniTabor() {

    const entity = "dítě";
    const entityBase = "jednotka grafu"

    const lukostrelbaLabel = "lukostřelba";
    const lezeniLabel = "lezení na stěně";
    const kanoeLabel = "jízda na kánoích";
    const chlapci = 'chlapci'
    const divky = 'dívky'

    const lukostrelbaM = cont([lukostrelbaLabel, chlapci], 6, entityBase);
    const lukostrelbaD = cont([lukostrelbaLabel, divky], 5, entityBase);

    const lezeniM = cont([lezeniLabel, chlapci], 3, entityBase);
    //const lezeniD = cont([lezeniLabel, divky], 7, entityBase);

    const kanoeM = cont([kanoeLabel, chlapci], 3, entityBase);
    const kanoeD = cont([kanoeLabel, divky], 4, entityBase);

    const chlapciDeltaLabel = `rozdíl chlapci ${lukostrelbaLabel} a ${kanoeLabel}`

    const jednotka = deduce(
        cont(chlapciDeltaLabel, 9, entity),
        deduce(
            lukostrelbaM,
            kanoeM,
            ctorDifference(chlapciDeltaLabel)
        ),
        ctorRate(['graf'])
    );

    const pocetChapcu = deduce(
        deduce(
            lukostrelbaM,
            lezeniM,
            kanoeM,
            sum(chlapci)
        ),
        jednotka
    )
    const pomer = ratios("poměr", [chlapci, divky], [4, 3]);

    const pocetDivek = deduce(
        last(pocetChapcu),
        pomer,
        nthPart(divky)
    )

    return {
        prvni: {
            deductionTree: deduce(
                lukostrelbaM,
                lukostrelbaD,
                ctorComparePercent()
            )
        },
        druha: {
            deductionTree: pocetChapcu
        },
        treti: {
            deductionTree: deduce(
                deduce(
                    kanoeD,
                    last(jednotka)
                ),
                pocetDivek,
                ctorRatio("ratio")
            )
        }
    }
}