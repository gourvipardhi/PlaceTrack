import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const result = await build({
  entryPoints:["App.jsx"], bundle:true, minify:true, write:false,
  outdir:"docs", define:{PUBLIC_DEMO:"true"}, legalComments:"inline"
});
const asset = ext => result.outputFiles.find(f => f.path.endsWith(ext)).text;
const html = (await readFile("index.html","utf8"))
  .replace('<link rel="stylesheet" href="/app.css" />', () => "<style>"+asset(".css")+"</style>")
  .replace('<script src="/app.js"></script>', () => "<script>"+asset(".js")+"</script>");
await mkdir("docs",{recursive:true});
await writeFile("docs/index.html", html);
