import { inferenceRule, type Predicate } from "../components/math.js";
import { computeTreeMetrics, deduce, isPredicate } from "./deduce-utils.js";
import { colors } from './color.utils.js';

export type State = {
    rows: (Row & { x: number; y: number })[];
};

export type Tile = { type: "tile"; id: string; label: string, predicate: Predicate | null, color: string };
export type Row = { type: "row"; id: string; items: (Tile | Row)[]; color: string };

export function convertState(row: Row): TreeNode {
    return convertRow(row)
}


export type Node = TreeNode | Predicate
export type TreeNode = {
    children?: Node[]
}

const colorCodes = Object.keys(colors)
function convertRow(row: Row): TreeNode {
    return {
        children: row.items.map(item =>
            item.type === "row"
                ? convertRow(item)
                : convertTile(item)
        ),
    };
}

function convertTile(tile: Tile): Predicate {
    return {
        ...tile.predicate
    };
}

const uniqueId = () => `id-${Math.random().toString(36).slice(2, 10)}`;
export function mapDeduceTree(node: any, nodeMap = new Map<string,Predicate>(), colorMap = new Map<any, string>()) {

    // Add node details if they exist
    if (isPredicate(node)) {
        if (!colorMap.has(node)) {
            colorMap.set(node, colorCodes[colorMap.size % colorCodes.length])
        }

        const newTile:Tile = {
            type: "tile",
            id: `tile-${uniqueId()}`,
            label: node.kind,
            predicate: node,
            color: colors[colorMap.get(node)] ?? 'white'
        }
        nodeMap.set(newTile.id, node)
        return newTile;

    }
    const newChildren: (Tile | Row)[] = []
    // Process children recursively
    if (node.children && Array.isArray(node.children)) {
        for (let i = 0; i != node.children.length; i++) {
            const child = node.children[i];
            const isConclusion = i === node.children.length - 1;
            if (isConclusion && isPredicate(child) && !colorMap.has(child)) {
                // colorMap.set(child, colorCodes[colorMap.size % colorCodes.length])
            }
            else {
                newChildren.push(mapDeduceTree(child, nodeMap, colorMap))
            }

        }
    }
    const items = newChildren;// newChildren.slice(0, -1);//map(d => convertFn != null ? convertFn(d) : d);
    const conclusion =  node.children.slice(-1)[0];
    const result: Row = {
        type: "row",
        id: `row-${uniqueId()}`,
        items,
        color: colors[colorMap.get(conclusion)] ?? 'white'
    };
    nodeMap.set(result.id,conclusion)
    return result;
}


const VARY_PATH = Symbol("VaryPath");
export function param(...segments) {
  return { [VARY_PATH]: segments };
}


export function deduceEx(node: Tile | Row, context: {deductions:TreeNode[]} = {deductions:[]}): TreeNode | Predicate {
    if (node.type === "tile") {
        return node.predicate;
    }

    const nodes = node.items.map(d => deduceEx(d, context));
    let treeNode: TreeNode | null
    try {
        treeNode = deduce(...nodes)
        context.deductions.push(treeNode);
    }
    catch (e) {
        console.warn(e, context);
        // console.log(context.deductions.map(d => inference(d)))
        return null;
    }
    
    return treeNode
}
export function inference(node: TreeNode): Predicate {
    if (isPredicate(node)) {
        return node;
    }

    const predicates = node.children.map(inference);    
    let predicate: Predicate | null
    try {
        predicate = inferenceRule(...predicates)
    }
    catch (e) {
        console.warn(e);
        predicate = null;
    }
   
    return predicate;
}

export function infer(node: Tile | Row): Tile {
    if (node.type === "tile") {
        return node;
    }

    const tiles = node.items.map(infer);
    const predicates = tiles.map(d => d.predicate)
    let predicate: Predicate | null
    try {
        predicate = inferenceRule(...predicates)
    }
    catch (e) {
        console.warn(e);
        predicate = null;
    }

    const result: Tile = {
        type: "tile",
        id: 'new',
        label: predicate != null ? predicate.kind : 'N/A',
        predicate,
        color: 'white'
    };
    return result;
}


export function getAtPath<T, V>(obj: T, path): V {
  let cur: any = obj;
  for (const key of path) {
    cur = cur[key];
  }
  return cur;
}
export function computeTreeDepth(d: TreeNode){
    return computeTreeMetrics(d).depth;
}
export function isLastPredicate(d: Predicate){
    return d.kind === "sum" || d.kind ==="sum-combine" || d.kind === "nth-part";
}
