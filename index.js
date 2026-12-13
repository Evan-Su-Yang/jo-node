const fs=require("fs"),{execSync,spawn}=require("child_process");
const port=process.env.PORT||8080;
if(!fs.existsSync("xray"))execSync("curl -sL -o x.zip https://github.com/XTLS/Xray-core/releases/latest/download/Xray-linux-64.zip && unzip -o x.zip xray && chmod +x xray",{stdio:"inherit"});
const cfg={log:{loglevel:"warning"},inbounds:[{port:+port,protocol:"vless",settings:{clients:[{id:"706c43c5-87fe-4492-8dca-e427305d7807"}],decryption:"none"},streamSettings:{network:"ws",wsSettings:{path:"/ws971"}}}],outbounds:[{protocol:"freedom"}]};
fs.writeFileSync("config.json",JSON.stringify(cfg));
spawn("./xray",["run","-c","config.json"],{stdio:"inherit"});
