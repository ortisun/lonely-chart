/*!
lonely-chart (MIT)

MIT License

Copyright (c) 2026 Marcelo Ortiz de Santana

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
async function e(e){let t=e instanceof WebAssembly.Module?e:await WebAssembly.compile(e),n=(await WebAssembly.instantiate(t,{})).exports,r=new TextEncoder,i=new TextDecoder,a=(...e)=>{let t=e.map(e=>r.encode(e)),i=t.reduce((e,t)=>e+t.length,0),a=n.lcl_input(i),o=new Uint8Array(n.memory.buffer,a,i),s=0;for(let e of t)o.set(e,s),s+=e.length;return t.map(e=>e.length)},o=e=>i.decode(new Uint8Array(n.memory.buffer,n.lcl_output(),e));return{compile(e,t=[],r={}){let[i=0,s=0,c=0]=a(e,t.join(`
`),JSON.stringify(r));return JSON.parse(o(n.lcl_compile(i,s,c)))},format(e){let[t=0]=a(e);return JSON.parse(o(n.lcl_format(t)))},open(e,t=[],r={}){let[i=0,s=0,c=0]=a(e,t.join(`
`),JSON.stringify(r));return JSON.parse(o(n.lcl_open(i,s,c)))},apply(e){let[t=0]=a(JSON.stringify(e));return JSON.parse(o(n.lcl_apply(t)))},locate(e){let[t=0]=a(e);return JSON.parse(o(n.lcl_locate(t)))},pathAt(e){return JSON.parse(o(n.lcl_path_at(e)))},describe(e){let[t=0]=a(e);return JSON.parse(o(n.lcl_describe(t)))},assetSets(){return JSON.parse(o(n.lcl_asset_sets()))},source(){return o(n.lcl_source())}}}const t=[`open`,`apply`,`locate`,`pathAt`,`describe`,`assetSets`];async function n(e,n){try{if(!t.includes(n.method))throw Error(`The compiler has no method \`${String(n.method)}\`.`);let r=await e,i=r[n.method];return{id:n.id,result:i.apply(r,[...n.args])}}catch(e){return{id:n.id,error:e instanceof Error?e.message:String(e)}}}const r=self,i=fetch(new URL(`lcl_wasm.wasm`,r.location.href)).then(e=>{if(!e.ok)throw Error(`The module of the compiler could not be loaded: lonely-chart serve answered ${e.status}.`);return e.arrayBuffer()}).then(t=>e(t));r.onmessage=e=>{n(i,e.data).then(e=>r.postMessage(e))};