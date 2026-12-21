// Modèle du voyageur pour le site : 4 animations, sans données orphelines,
// quantifié (positions 14 bits, normales 10 bits, poids 8 bits), données embarquées en base64 dans un seul .json.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { prune, resample, dedup, quantize } from '@gltf-transform/functions'
import fs from 'node:fs'
const KEEP = new Set(['Idle_Loop', 'Walk_Loop', 'Idle_Torch_Loop', 'PickUp_Table'])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(process.argv[2])
const root = doc.getRoot()
for (const a of root.listAnimations()) if (!KEEP.has(a.getName())) { for (const s of a.listSamplers()) s.dispose(); for (const c of a.listChannels()) c.dispose(); a.dispose() }
// le maillage des articulations (matériau M_Joints) est gardé : sans lui, le corps est troué à la taille, aux coudes et aux genoux
// le moteur de glyphes n'utilise ni textures ni tangentes
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) for (const k of p.listSemantics()) if (/TEXCOORD|TANGENT|COLOR/.test(k)) p.setAttribute(k, null)
for (const a of root.listAccessors()) if (!a.listParents().some((p) => p.propertyType !== 'Root')) a.dispose()
await doc.transform(resample({ tolerance: 2e-3 }), dedup(), prune(), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeWeight: 8, quantizeTexcoord: 10 }))
const { json, resources } = await io.writeJSON(doc, { format: 'json' })
for (const b of json.buffers ?? []) b.uri = 'data:application/octet-stream;base64,' + Buffer.from(resources[b.uri]).toString('base64')
fs.writeFileSync(process.argv[3], JSON.stringify(json))
console.log(fs.statSync(process.argv[3]).size, json.extensionsUsed, json.animations.map((a) => a.name), json.accessors.length)
