const http=require('node:http'), fs=require('node:fs'), path=require('node:path')
const root=path.resolve('out')
http.createServer((req,res)=>{
 let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname)
 if(file===root) file+='/index.html'
 if(!path.extname(file))file+='.html'
 if(!file.startsWith(root+'/')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end()
 res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'})[path.extname(file)]||'application/octet-stream')
 fs.createReadStream(file).pipe(res)
}).listen(Number(process.argv[3] || 3001),'127.0.0.1',()=>console.log('Preview ready'))
