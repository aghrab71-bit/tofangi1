import re,json
from PIL import Image
def sub(f,a,b):
    s=open(f).read();assert a in s,(f,a);open(f,'w').write(s.replace(a,b))
h='www/index.html'
sub(h,"</script>\n</body>","</script>\n<script src=\"world.js\"></script>\n</body>")
sub(h,'کالاف VR','جنگجوی ایرانی');sub(h,'واقعیت افزوده','نبرد در شهر')
sub(h,"VERSION='3.0.0'","VERSION='4.0.0'")
for f,a,b in [('capacitor.config.json','کالاف VR','جنگجوی ایرانی'),('package.json','"version": "3.0.0"','"version": "4.0.0"'),('package.json','"three": "0.128.0",','"three": "0.128.0",\n    "fflate": "0.6.9",')]: sub(f,a,b)
w='.github/workflows/build.yml'
sub(w,'www/lib/\n          cp -r','www/lib/\n          cp node_modules/three/examples/js/loaders/GLTFLoader.js node_modules/three/examples/js/loaders/FBXLoader.js www/lib/\n          cp node_modules/fflate/umd/index.js www/lib/fflate.js\n          cp -r')
s=open(w).read();s=re.sub(r'      - name: Add camera permission.*?(?=      - name: Lock landscape)','',s,flags=re.S);open(w,'w').write(s)
im=Image.open('/mnt/user-data/uploads/file_00000000a628821086e93e7ae32ca889.png').convert('RGB')
im.resize((1024,1024),1).save('assets/icon-only.png')
bg=Image.new('RGB',(1024,1024),(0,0,0));bg.save('assets/icon-background.png')
fg=Image.new('RGBA',(1024,1024),(0,0,0,0));fg.paste(im.resize((720,720),1),(152,152));fg.save('assets/icon-foreground.png')
