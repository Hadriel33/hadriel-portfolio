// Allège le voyageur : modeles/voyageur.json (original) vers public/models/voyageur.json (compressé, lu par hero.ts).
// npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer && node scripts/modele.mjs
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { reorder, resample } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import { readFileSync, writeFileSync } from 'node:fs'
await MeshoptEncoder.ready; await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const json = JSON.parse(readFileSync('modeles/voyageur.json')), resources = {}
json.buffers.forEach((b, i) => { resources[`b${i}.bin`] = new Uint8Array(Buffer.from(b.uri.split(',')[1], 'base64')); b.uri = `b${i}.bin` })
const d = await io.readJSON({ json, resources })
await d.transform(resample({ tolerance: 1e-4 }), reorder({ encoder: MeshoptEncoder, target: 'size' }))
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER })
const o = await io.writeJSON(d)
for (const b of o.json.buffers) if (b.uri) b.uri = 'data:application/octet-stream;base64,' + Buffer.from(o.resources[b.uri]).toString('base64')
writeFileSync('public/models/voyageur.json', JSON.stringify(o.json))
