"""Build only from verified public metadata. No audio or account data."""
import os, subprocess, hashlib, shutil, tarfile, json
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
import re
dist='_site/'
Path(dist).mkdir(exist_ok=True)
for file in ['.nojekyll','app.js','browse.js','collection.js','data.js','explorer.js','index.html','pool.js','README.md']:
    shutil.copyfile(file,dist+file)
cache=Path(os.getenv('NEEDLE_CACHE','cache'))
cache.mkdir(exist_ok=True)
def fetch(name,url,expected):
    path=cache/name
    if not path.exists():
        subprocess.run(['curl','-fsSL','--retry','3','--max-time','300','-o',str(path),url],check=True)
    with open(path,'rb') as handle:
        if hashlib.file_digest(handle,'sha256').hexdigest()!=expected:
            raise ValueError('Snapshot checksum mismatch for '+name)
    print('Verified',name,flush=True)
fetch('dataset.csv','https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset/resolve/main/dataset.csv','b202fa49909b2d5cef71a04b1d21243cfeb36414535f2ca9272aa646721177bd')
fetch('recording.tar.xz','https://data.metabrainz.org/pub/musicbrainz/data/json-dumps/20261216-001001/recording.tar.xz','231dc9b9e06ec4d7740c9419841e2a7f34294e76b0a351fe5b5ed525e8951e5f')
for j,digest in enumerate(['e084722c1d6e4b77acb1a78054539a5486b0e8fd7b6085218a6c3c8a42a4dcc9','b918e304b976e988b40da61e23e73132496c5ffcad4163408e6c929e3f3cc996','e48dca8f5ee9f4316a73808769e0319f1edf125ee7f93608666e5ca50763ca9f']):
    fetch(f'train-{j}.parquet',f'https://huggingface.co/datasets/meilisearch/musicbrainz-songs/resolve/main/data/train-{j}.parquet',digest)
def credit(obj):
    return ''.join((c.get('name') or c.get('artist',{}).get('name',''))+
                   c.get('joinphrase','') for c in obj.get('artist-credit',[])).strip()

def links(rec):
    sp=yt=''
    for rel in rec.get('relations',[]):
        url=urlsplit(rel.get('url',{}).get('resource',''))
        host=url.hostname
        if host=='open.spotify.com':
            m=re.search(r'/track/([A-Za-z0-9]{22})(?:/|$)',url.path)
            if m: sp=m[1]
        if host in ('www.youtube.com','youtube.com','music.youtube.com','m.youtube.com','youtu.be'):
            val=url.path.strip('/') if host=='youtu.be' else parse_qs(url.query).get('v',[''])[0]
            if re.fullmatch(r'[A-Za-z0-9_-]{11}',val): yt=val
    return sp,yt

with tarfile.open(cache/'recording.tar.xz','r|xz') as tar,open('standalone.json','w') as out:
 for part in tar:
  if part.name!='mbdump/recording':continue
  for l in tar.extractfile(part):
   r=json.loads(l)
   artist=credit(r)
   genres=r.get('genres') or [g for a in r.get('artist-credit',[]) for g in a['artist'].get('genres',[])]
   genre=', '.join(g['name'] for g in sorted(genres,key=lambda g:-g['count'])[:3])
   print(json.dumps([r['title'],artist,'',(r.get('first-release-date') or '')[:4],genre,*links(r),r['id']],ensure_ascii=False),file=out)
import duckdb
db=duckdb.connect()
db.execute("set threads=5;set memory_limit='2800MB'; set preserve_insertion_order=false; set temp_directory='./tmpDuck';")
db.execute(f"""create view mb as select artist,title,album,coalesce(released_year::varchar,'') as yr,coalesce(array_to_string(genres[:3],', '),'') as g,rating from read_parquet('{cache.as_posix()}/train-[012].parquet') where artist is not null and title is not null and artist<>'' and title<>'' """)
print(db.execute("select count(*),sum((g!='')::int), count(distinct artist) from mb").fetchall(),flush=True)
db.execute("""copy (select artist,title,album,yr,g from mb where g!='' qualify row_number() over(partition by lower(artist),lower(title) order by rating desc,yr asc)=1 order by hash(artist,title) limit 650000) to 'featured.json' (format json,array false)""")
db.close()
import csv,re,unicodedata,random,json,gzip,os
from collections import Counter

os.makedirs(dist+'pool',exist_ok=True)
def key(a,t):
 return re.sub(r'[^\w]+',' ',''.join(c for c in unicodedata.normalize('NFD',a+' '+t) if not unicodedata.combining(c)).lower()).strip()
seed=json.loads(open(dist+'data.js').read().split('=',1)[1])
seen={key(x[1],x[0]) for x in seed}
stats=Counter()
ix=[]
random.seed(42)
def chunks(rows,src):
 random.shuffle(rows)
 for i in range(0,len(rows),9500):
  arr=rows[i:i+9500]
  buf=json.dumps(arr,ensure_ascii=False,separators=(',',':')).encode()
  with open(dist+'pool/'+str(len(ix))+'.bin','wb') as out: out.write(gzip.compress(buf,compresslevel=6,mtime=0))
  ix.append([len(ix),len(arr),src])
 print(src,len(rows),flush=True)
rows=[]
for r in csv.DictReader(open(cache/'dataset.csv')):
 a=r['artists'].replace(';',', ');t=r['track_name'];k=key(a,t)
 if k in seen or not a or not t:continue
 seen.add(k)
 e,v,c,i,d,l=[round(float(r[s])*100) for s in ('energy','valence','acousticness','instrumentalness','danceability','liveness')]
 m=' '.join(x for x,flag in [('energetic',e>=72),('calm',e<=32),('happy',v>=70),('sad',v<=27),('acoustic',c>=75),('instrumental',i>=70),('dance',d>=72)] if flag)
 rows.append([t,a,r['album_name'],'',r['track_genre'],m,e,v,c,i,r['track_id'],'',int(r['popularity']),d,l,'Spotify dataset'])
 stats['spotify']+=1
chunks(rows,'Spotify')
rows=[]
mb=[json.loads(line) for line in open('standalone.json')]
for t,a,b,y,g,s,u,mid in sorted(mb,key=lambda x:-int(bool(x[5]))-int(bool(x[6]))):
 k=key(a,t)
 if k in seen or not a or not t:continue
 seen.add(k)
 stats['spotify']+=bool(s);stats['youtube']+=bool(u)
 rows.append([t,a,b,y,g,s,u])
chunks(rows,'Standalone')
rows=[]
for line in open('featured.json'):
 x=json.loads(line);a=x['artist'];t=x['title'];k=key(a,t)
 if k in seen:continue
 seen.add(k);rows.append([t,a,x['album'] or '',x['yr'],x['g'],'',''])
chunks(rows,'Releases')
print(stats,len(seen),len(ix))
open(dist+'pool.js','w').write('const pools='+json.dumps(ix)+';')
assert len(seen)>850000 and len(ix)>=90
