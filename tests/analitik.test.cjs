const assert=require("assert");
const {_test}=require("../site/api/analitik.js");
assert.equal(_test.cleanInput("123456789012345"),"123456789012345");
assert.equal(_test.cleanInput("https://www.tiktok.com/@x/video/1?u=1"),"https://www.tiktok.com/@x/video/1");
assert.equal(_test.cleanInput("https://evil.com/@x"),null);
assert.equal(_test.cleanInput("https://tiktok.com.evil.com/x"),null);
assert.equal(_test.cleanInput("javascript:1"),null);
const n=_test.normalize({id:"1",title:"t",duration:10,play:"/v.mp4",size:1000,author:{unique_id:"u"},music_info:{},play_count:5});
assert.equal(n.statistik.ditonton,5); assert.equal(n.varian[0].ukuranByte,1000);
console.log("analitik unit ok");
const full=_test.normalize({id:"7460937381265411370",aweme_id:"media1",region:"US",title:"x",content_desc:["d"],create_time:1,duration:10,
 play:"/v.mp4",size:1000,images:["a","b"],is_ad:false,item_comment_settings:0,is_nff_or_nr:false,mentioned_users:"2,3",
 commerce_info:{adv_promotable:true,branded_content_type:0},anchors:[{id:"a1",keyword:"k",type:1}],
 author:{id:"9",unique_id:"u",nickname:"U",avatar:"https://x/a.jpg"},
 music_info:{id:"8",title:"m",author:"ar",album:"al",duration:9,create_time:2,original:true,cover:"https://x/m.jpg"},
 play_count:100,digg_count:10,comment_count:5,share_count:3,collect_count:2,download_count:1});
assert.equal(full.informasi.wilayah,"US"); assert.equal(full.informasi.pembuat.id,"9");
assert.equal(full.informasi.urlKanonis,"https://www.tiktok.com/@u/video/7460937381265411370");
assert.equal(full.hitungan.totalInteraksi,20); assert.equal(full.hitungan.rasioInteraksiPersen,20);
assert.equal(full.statusPenyedia.iklan,false); assert.equal(full.statusPenyedia.pengaturanKomentarKode,0);
assert.equal(full.statusPenyedia.anchor[0].kataKunci,"k"); assert.equal(full.informasi.jumlahGambar,2);
assert.ok(!("shadowBan" in full.statusPenyedia));
console.log("analitik expanded ok");
