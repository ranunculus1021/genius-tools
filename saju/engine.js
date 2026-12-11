/*!
 * saju/engine.js — 만세력 + 무료 리포트 엔진 (지니어스 툴즈)
 *
 * 절기 데이터: 한국천문연구원 「24기 입기 시각(1920~2100)」 2026-09-01판 (KST, 분 단위)
 *   https://astro.kasi.re.kr/kor/almanac/solarTerms/download
 *   원문 보관: work/saju-data/24gi-1920-2100.txt (레포 밖)
 *
 * 규칙
 *   - 연주는 입춘, 월주는 12절(소한·입춘·경칩·청명·입하·망종·소서·입추·백로·한로·입동·대설) 기준
 *   - 일주는 23:00부터 다음 날로 넘어가는 조자시(早子時) 기준
 *   - 입력 시각은 한국 표준시(KST) 벽시계 시각. 과거 표준자오선 변경·서머타임은 보정하지 않음
 *   - 한국 음력(평달·윤달)은 KASI 월별 초하루·대소로 양력 생일을 구한 뒤 같은 절기·시각 규칙을 적용
 *
 * 이 파일에는 유료 리포트 본문이 없다. 유료 본문은 서버(worker)에서만 만든다.
 */
(function (root) {
  'use strict';

  var START_YEAR = 1920, END_YEAR = 2100;
  var GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var GAN_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var ZHI_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var ELEM = ['목', '화', '토', '금', '수'];
  var ELEM_HANJA = ['木', '火', '土', '金', '水'];
  var ELEM_COLOR = ['#3f8f5c', '#c8553d', '#a9853f', '#8c8f96', '#3d6f9e'];
  var GAN_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var ZHI_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var ZHI_MAIN_GAN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; // 지지 본기(정기)
  var ZHI_ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

  // 12절. 각 해 1월 1일 0시(KST)부터의 경과 분을 base36 4자리로 이어 붙인 표.
  // 순서: 소한 입춘 경칩 청명 입하 망종 소서 입추 백로 한로 입동 대설
  var JIEQI_B36 = '06nh13f220hr2y2r3w8n4uwe5ttv6spy7ra38pb59mrhajqu05ta12kw1znl2x8l3veg4u255szj6rvj7qfm8ogn9lwyaiwb062t12ui1zxa2xia3vo54ubu5t996s5d7qpi8oql9m6xaj6b06cq134c20702xry3vxq4ule5tiu6sf07qz98p0f9mgsajg506mi13e220go2y1l3w7e4uv25tsh6soo7r8y8pa49mqhajpt05s512jp1zmc2x7a3vd64u0w5syd6ruj7qes8ofz9lweaivs062612tq1zwc2xh63vmw4uai5t7u6s3w7qo48opd9m5waj5f06bx133i20622xqu3vwh4uk15the6sdj7qxt8oz39mflajf206lj13d420fp2y0j3w674utt5tr86sng7r7q8p8y9mpeajot05ra12ix1zlk2x6f3vc44tzn5sww6rsx7qd48oeb9luraiu8060r12sf1zv52xg13vlr4u9a5t6k6s2l7qms8oo19m4kaj4306ak1325204q2xpk3vva4uiu5tg66sc97qwh8oxr9meaajds06k913bt20ed2xz63w4v4usg5tps6slw7r638p7a9mnqajn605pn12h91zjv2x4q3vai4ty55svk6rrq7qbx8od49ltjaisz05zg12r41ztq2xek3vk74u7p5t506s147qlc8oml9m33aj2l0692130p203a2xo23vto4uh65tei6sao7qv08owc9mcuajc906in13a520cp2xxj3w384uqv5toa6skj7r4x8p689mmrajm605ok12g21zik2x3d3v934twn5sty6rq17qab8obn9ls7airq05y712pr1zsa2xd13vin4u675t3j6rzp7qk08old9m20aj1m068412zm20222xmp3vs94ufs5td66s9f7qtu8ov99mbwajbh06i0139k20c02xwn3w244upk5tmw6sj37r3h8p4u9mlfajky05ng12f21zhm2x2d3v7y4tvf5ssr6roy7q9c8oaq9lrcaiqw05xe12p11zrl2xcc3vhv4u595t2g6ryi7qiu8oka9m0zaj0n067712ys201b2xlz3vrh4uev5tc36s877qsj8oty9manaja906gr138b20as2xvi3w144uon5tm06si77r2k8p3x9mkjajk405mm12e71zgq2x1g3v714tuh5srr6rnt7q828o9d9lpyaipk05w412ns1zqd2xb33vgl4u415t1b6rxg7qhr8oj59lzraizc065u12xe1zzw2xkk3vq34udj5taw6s757qrl8ot19m9oaj9806fo1376209m2xu93vzs4un85tkk6sgq7r158p2k9mj7ajiq05l512cn1zf32wzs3v5d4tsv5sq86rmf7q6u8o8b9lp0aiol05v312ml1zoz2x9k3vf14u2f5szp6rvv7qga8ohs9lykaiya064u12wd1zyr2xj93vol4ubx5t966s5d7qpu8orc9m83aj7q06ea135t20872xsr3vy64ulk5tix6sf77qzq8p189mhyajhk05k212bm1ze22wyp3v444trg5son6rkr7q558o6m9lndain105tl12l71znp2x8b3vdq4u115sy76rub7qeq8og99lx3aiwt063c12uu1zx72xhr3vn64uaj5t7u6s427qok8oq49m6xaj6n06d6134o20702xrj3vwy4ukc5thm6sds7qy78ozo9mgeajg205im12a71zcm2wx73v2m4tq15snc6rjk7q408o5i9lm8ailw05sg12k11zmh2x703vcd4tzo5swx6rt57qdn8of79lw0aivq062a12tu1zw92xgr3vm34u9c5t6k6s2s7qnc8ooy9m5qaj5d06bu133b205o2xq83vvn4uj15tgd6sco7qx98oyx9mfqajfe05hv129a1zbn2ww63v1l4toy5sm76ric7q2t8o4f9llaail205rn12j51zli2x5y3vb94tyj5svr6rry7qcf8oe29luzaiut061e12sw1zv52xfj3vks4u825t5e6s1p7qmc8oo09m4waj4p06ba132t20542xpi3vur4ui05tf86sbg7qvz8oxm9mefaje505gq128a1zap2wv73v0i4tnq5skx6rh57q1o8o3b9lk7aijy05qi12i21zkf2x4w3va64txe5suj6rqp7qb88ocx9ltvaitq060c12rv1zu62xel3vjt4u705t456s0b7qku8omh9m3daj35069q1317203i2xnx3vt84ugj5tdu6sa37qun8owa9md5ajcw05fh126z1z9b2wtr3uz24tmb5sjk6rfq7q078o1t9linaiif05p212gm1ziy2x3e3v8m4tvs5ssz6rp67q9q8obe9lsaais105yl12q11zsb2xco3vhw4u555t2f6rys7qji8olb9m29aj20068i12zw20242xmh3vrp4uey5tc76s8h7qt38ouu9mbrajbj05e1125g1z7p2ws23uxa4tkj5shr6re17pyn8o0f9lhgaiha05nw12fc1zhj2x1t3v6y4tu45srb6rnl7q898oa39lr6air505xu12pb1zri2xbp3vgr4u3u5t0z6rx97qhx8ojq9m0raj0m067912yr20102xla3vqe4udj5tar6s727qrs8otm9manajah05d3124l1z6w2wra3uwg4tjk5sgo6rcu7pxg8nz89lgaaig705mv12ef1zgq2x133v694ttb5sqd6rmi7q728o8v9lpyaipw05wk12o01zq82xai3vfn4u2t5t016rwb7qh08oiu9lzxaizu066h12xx20052xkf3vpk4ucs5ta06s697qqt8osj9m9iaj9d05c1123j1z5t2wq53uvb4tih5sfo6rbx7pwj8nya9lf9aif305lr12d91zfj2wzt3v4w4ts05sp76rli7q688o829lp4aip005vn12n41zpb2x9k3ven4u1q5syv6rv67qfw8ohr9lysaiym065512wj1zyp2xiy3vo34ub95t8h6s4u7qpm8orj9m8maj8g05az122c1z4g2woq3utv4th05se76rag7pv58nx19le5aie405ks12c81zec2wyi3v3j4tqk5snp6rjy7q4n8o6j9lnpainp05ud12ls1znu2x7w3vcu4tzv5sx36rth7qec8ogc9lxiaixg064412vj1zxn2xhr3vmq4u9r5t6x6s387qo08opw9m71aj6y059m12131z3a2wni3usi4tfh5scj6r8s7pti8nvf9lcmaicl05j912aq1zcv2wx13v1z4toy5sm06ria7q318o529lmbaime05t412kk1zmo2x6t3vbr4tyq5svt6rs17qcr8oep9lvwaivw062l12u01zw42xg93vl94u8a5t5g6s1r7qmi8oof9m5laj5k058911zp1z1v2wm13ur24te35sb86r7i7ps88nu49lbaaiba05i0129j1zbq2wvw3v0u4tnt5skv6rh47q1v8o3t9ll0aikz05rm12j11zl42x583va64tx65sud6rqs7qbp8odr9lv0aiuy061j12sw1zuy2xf23vk24u755t4c6s0p7qli8onj9m4raj4q057c11yq1z0s2wkw3upv4tcx5sa16r6c7pr58nt59lafaiah05h6128l1zal2wul3uzf4tmd5sji6rfw7q0s8o2w9lk8aike05r512il1zkm2x4l3v9d4tw95std6rpq7qam8oco9ltyaitz060p12s41zu72xe83vj24u5z5t326rzf7qkb8ome9m3oaj3p056d11xt1yzx2wk03uox4tbu5s8v6r547ppy8ns19l9dai9h05g8127o1z9s2wtu3uyp4tll5sik6rer7pzj8o1l9liyaij205ps12h51zj52x343v7y4tuw5ss06roc7q988obd9lspaist05zj12qw1zsw2xcv3vhq4u4q5t1v6ry87qj18ol19m2baj2d055311wj1yyl2wim3unh4tae5s7h6r3r7pol8nql9l7uai7x05en12631z852ws33uwv4tjp5sgr6rd57py38o099lhnaihr05og12fu1zhu2x1t3v6k4ttf5sqi6rmv7q7t8oa09lrcaire05y112pc1zrb2xba3vg34u305t036rwg7qhe8ojl9m0zaj12053q11v21yx02wgy3ulr4t8n5s5q6r217pmy8np49l6kai6s05dl12501z6y2wqu3uvk4tid5sfe6rbp7pwl8nyq9lg7aige05n712el1zgi2x0c3v4z4trr5sou6rl97q6a8o8j9lpzaiq505ww12oa1zq92xa63vew4u1q5syt6rv77qg58oic9lzqaizv052m11u11yw32wg23uku4t7n5s4n6r0w7pls8nnz9l5eai5l05cc123r1z5q2wpn3uub4th35se36rae7pvd8nxo9lf7aifg05m912dm1zfk2wzf3v454tqy5so06rkd7q5c8o7j9lozaip505vw12na1zp82x943vdu4u0p5sxr6ru57qf38oh99lyoaiyt051k11sy1yux2wet3ujj4t6d5s3f6qzs7pkr8nmy9l4eai4l05bd122s1z4s2wop3utd4tg55sd66r9j7pui8nwr9le8aiee05l312ce1zea2wy33v2r4tpi5sml6rj17q458o6i9lo0aio605uu12m31znx2x7q3vcf4tza5swe6rsu7qdw8og79lxqaixy050n11rz1ytu2wdn3uib4t545s256qyi7pjh8nlr9l3bai3l05ae121r1z3k2wn83urq4tee5sbe6r7t7psw8nva9lcxaida05k512bj1zdc2wx13v1j4to65sl76rhn7q2r8o549lmoaimx05tp12l31zmz2x6q3vba4txy5suw6rr97qcb8oeo9lw8aiwh04z911qm1ysj2wcd3ugx4t3l5s0h6qws7phs8nk59l1sai25058z120e1z2b2wm43uqp4tdc5sa96r6j7prh8ntt9lbgaibt05im129y1zbs2wvh3v014tmq5sjp6rg37q148o3h9ll3aile05s712jj1zld2x533v9o4twg5sti6rpx7qay8od99luraiv104xu11p91yr62way3ufk4t2a5rza6qvo7pgo8niy9l0hai0q057j11yw1z0r2wkh3uoy4tbl5s8j6r4z7pq58nsl9la9aiak05hb128m1zaf2wu43uyn4tlc5sid6rev7q028o2j9lk6aikf05r412id1zk42x3u3v8e4tv45ss56rol7q9q8oc69ltuaiu504ww11o61ypw2w9k3ue24t0p5rxp6qu47pf88nhq9kzhahzx056t11y51yzw2wji3unx4taj5s7i6r3x7pp28nrj9l9aai9p05gk127w1z9m2wt63uxj4tk35sh16rdi7pyr8o1a9lj0aije05q812hk1zjc2x2y3v7d4ttz5sqy6rnd7q8j8ob19lsrait404vy11nc1yp62w8w3ude4szz5rwv6qt77pea8ngq9kygahyv055r11x41yyw2wii3umv4t9e5s696r2l7pnq8nqa9l83ai8k05fh126t1z8j2ws43uwi4tj45sg26rci7pxo8o059lhvaii905p412gg1zi72x1u3v694tsw5spv6rma7q7e8o9u9lrhairu04uo11m11ynu2w7h3ubv4sye5rvb6qrp7pcu8nfb9kx1ahxg054b11vp1yxi2wh53ulj4t825s4z6r1f7pmm8np59l6wai7905e1125b1z702wqk3uuy4thi5seg6rax7pw68nys9lgkaigx05np12ew1zgk2x033v4i4tr45so46rkl7q5t8o8d9lq6aiql04tf11ko1ymd2w5x3uac4swx5rtw6qqc7pbi8ne19kvuahwc053811uj1yw62wfl3ujt4t685s346qzl7pkv8nnj9l5eai5x05cv12461z5t2wp93uth4tfx5scv6r9e7puq8nxe9lf8aifn05mi12dt1zfi2wz13v3d4tpu5smr6rj77q4g8o739loxaipd04s711ji1yl72w4r3u914svg5rs96qom7p9u8nch9kufahuz051w11t81yux2wef3uiq4t575s226qyh7pjp8nmc9l4aai4u05bq12301z4m2wo23usb4tet5sbq6r867ptg8nw39ldyaieh05ld12cn1zea2wxq3v1z4toi5slg6rhy7q368o5s9lnmaio404r011id1yk42w3n3u7y4sug5rrd6qnu7p938nbo9ktiahu0050x11s81ytw2wdb3uhi4t3w5s0q6qx77pik8nlb9l39ai3s05an121w1z3i2wmx3ur44tdk5sai6r717psg8nv79ld5aidn05kg12bo1zd92wwo3v0y4tnh5skf6rgw7q288o4y9lmwainf04qa11hj1yj32w2h3u6n4st15rpv6qma7p7l8nab9ksbahsz04zz11rb1ysw2wc83ugc4t2p5rzk6qw27phe8nk69l26ai2s059q12101z2l2wlx3uq04tcd5s976r5p7pr38ntv9lbuaice05ja12al1zc72wvk3uzp4tm25siw6rfc7q0n8o3e9lldaily04ov11g61yhu2w1b3u5j4srx5ror6ql57p6f8n959kr4ahrr04yp11q01yrk2waw3uf04t1b5ry36qui7pft8nil9l0nai1b058a11zk1z132wke3uoh4tau5s7q6r497ppm8nse9ladaiax05hu12931zao2wu13uy74tkn5shk6re37pzf8o259lk2aikm04ni11es1yge2vzr3u3u4sq55rmy6qje7p4r8n7j9kpjahq604x411oe1ypz2w9a3udd4szp5rwj6qt27pei8nhe9kzgai01056w11y21yzj2wit3umx4t9a5s666r2q7po78nr49l97ai9t05go127u1z9a2wsj3uwl4tiy5sfu6rcc7pxr8o0m9liqaijf04md11dm1yf32vyd3u2g4sos5rlo6qi77p3l8n6g9kokahpb04wc11nn1yp32w893uc64syd5rv56qrn7pd58ng29ky8ahz0056111xc1yyt2wi03ulw4t835s4w6r1g7pmz8npx9l82ai8q05fo126y1z8i2wrt3uvv4ti55sey6rbg7pww8nzs9lhxaiil04lk11cu1yee2vxo3u1p4snw5rkk6qgx7p2a8n569kndaho504v711mi1yo12w7a3uba4sxj5rua6qqq7pc58nf29kx9ahxz054z11w81yxo2wgw3ukx4t785s436r0l7pm18nox9l71ai7q05eo125x1z7e2wql3uul4tgw5sdq6ra87pvm8nyg9lgjaih704k611bg1yd02vwa3u0b4smm5rjg6qg07p1g8n4c9kmfahn404u211lb1ymr2w5x3u9v4sw25rsu6qpd7pax8ndx9kw5ahwu053r11uw1ywa2wff3ujc4t5j5s2d6qyz7pkk8nnl9l5sai6h05dd124h1z5u2wp03ut04tfb5sc76r8s7puc8nxc9lfkaigb04j911af1ybs2vuv3typ4sku5rhl6qe27ozk8n2k9kkuahlp04ss11k21ylg2w4g3u884suc5rr26qnn7p988ncb9kumahvf052g11to1yv22we43uhx4t415s0t6qxe7pj08nm39l4dai5505c4123c1z4q2wnu3uro4tds5sah6r6y7psg8nvh9ldraiel04hm118v1yac2vti3txf4sjk5rga6qcr7oy98n1a9kjlahkh04rj11is1yk52w373u704st45rpu6qmb7p7u8nax9kt9ahu5051811sh1ytu2wcu3ugm4t2q5rzi6qw27phm8nkn9l2xai3q05ar12201z3f2wmi3uqe4tcm5s9g6r617prm8num9lcuaidm04gn117w1y9c2vsg3tw94sic5rf16qbi7ox28n049kieahj904qa11hk1yiz2w223u5u4srx5rom6ql67p6u8n9z9kscaht6050411r91ysk2wbm3ufh4t1n5ryh6qv37pgr8njx9l2aai3405a312171z2g2wlg3upa4tbg5s876r4q7pqa8ntd9lbraicn04fp116w1y882vr83tv04sh45rdw6qai7ow48mz89khmahij04pn11gv1yi52w123u4q4sqq5rng6qk17p5q8n8x9krdahsa04zd11ql1yrw2wat3ueg4t0e5rx36qtp7pfd8nik9l0zai1u058u12011z1d2wke3uo64ta85s6z6r3j7pp78nsd9lasaibo04ep115w1y782vq83tty4sfy5rcj6q8z7ouj8mxp9kg6ahh604oa11fj1ygu2vzr3u3f4spd5rm06qij7p458n7c9kptahqr04xt11p01yq92w953ucv4syy5rvq6qsc7pe08nh69kzlai0h057j11yq1z012wiy3umn4t8o5s5d6r1w7pnh8nql9l8yai9u';

  var JIE_KIND = [23, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
  var JIE_MONTH_ZHI = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0];
  var JIE_NAME = ['소한', '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설'];

  function b36(s) {
    var n = 0, i;
    for (i = 0; i < s.length; i++) n = n * 36 + parseInt(s.charAt(i), 36);
    return n;
  }

  function daysFromCivil(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    var era = Math.floor(y / 400);
    var yoe = y - era * 400;
    var doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    var doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468; // 1970-01-01 기준 일수
  }
  var ORIGIN = daysFromCivil(START_YEAR, 1, 1);

  function civilFromDays(z) {
    z += 719468;
    var era = Math.floor(z / 146097);
    var doe = z - era * 146097;
    var yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    var y = yoe + era * 400;
    var doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    var mp = Math.floor((5 * doy + 2) / 153);
    var d = doy - Math.floor((153 * mp + 2) / 5) + 1;
    var m = mp + (mp < 10 ? 3 : -9);
    return { y: y + (m <= 2 ? 1 : 0), m: m, d: d };
  }

  // 한국천문연구원 음양력변환계산의 ‘특정 음력일 찾기’에서 받은 초하루와 월일수(2026-12-11).
  // https://astro.kasi.re.kr/life/pageView/8 · https://www.data.go.kr/data/15012679/openapi.do
  // /life/lunc/between?start_yyyy=1921&end_yyyy=2050&mm=01&dd=01&isLeap=0
  // mm=01..12, isLeap=0(평달)/1(윤달). 한 행당 음력 한 해, S=29일, L=30일, 소문자=앞 평달의 윤달.
  var LUNAR_FIRST_YEAR = 1921;
  var LUNAR_YEARS = [
    'LSLSSLSSLSLL', 'LSLLSsLSSLSLL', 'SLLSLSLSLSSL', 'LSLSLLSLSLSS', 'LSLLsLSLLSLSL', // 1921–1925
    'SSLSLSLLSLLS', 'LSSLSLSLLSLL', 'SLsSLSSLLSLLL', 'SLSSLSSLSLLL', 'SLLSSLsSLSLLS', // 1926–1930
    'LLLSSLSSLSLS', 'LLLSLSLSSLSL', 'SLLSLlSLSLSSL', 'SLSLLSLLSLSL', 'SSLSLSLLSLLS', // 1931–1935
    'LSSlSLSLSLLLS', 'LSSLSSLSLLLS', 'LLSSLSSlSLLSL', 'LLSSLSSLSLSL', 'LLSLSLSSLSLS', // 1936–1940
    'LLSLLSlSSLSLS', 'LSLLSLLSLSSL', 'SLSLSLLSLLSL', 'SSLSlSLSLLSLL', 'SSLSSLSLLLSL', // 1941–1945
    'LSSLSSLSLLSL', 'LLsSLSSLSLSLL', 'LSLSLSSLSLSL', 'LLSLSLSsLSLSL', 'LSLLSLSSLSLS', // 1946–1950
    'LSLLSLSLSLSL', 'SLSLSlLSLSLSL', 'SLSSLLSLLSLL', 'SSLSSLSLLSLL', 'LSSlSSLSLSLLL', // 1951–1955
    'SLSLSSLSLSLL', 'LSLSLSSLsLSLL', 'SLLSLSSLSLSL', 'SLLSLSLSLSLS', 'LSLSLLsLSLSLS', // 1956–1960
    'LSLSLSLLSLSL', 'SLSSLSLLSLLS', 'LSLSsLSLSLLLS', 'LSLSSLSLSLLL', 'SLSLSSLSSLLL', // 1961–1965
    'SLLsLSSLSSLLS', 'LLSLLSSLSLSL', 'SLLSLSLsLSLSL', 'SLSLSLLSLSLS', 'LSSLLSLSLLSL', // 1966–1970
    'SLSSLsLSLLLSL', 'SLSSLSLSLLLS', 'LSLSSLSSLLLS', 'LLSLsSLSSLLSL', 'LLSLSSLSSLSL', // 1971–1975
    'LLSLSLSLsLSSL', 'LSLLSLSLSLSS', 'LLSLSLLSLSLS', 'LSSLSLlSLLSLS', 'LSSLSLSLLSLL', // 1976–1980
    'SLSSLSSLLSLL', 'LSLSsLSSLLSLL', 'LSLSSLSSLSLL', 'LSLLSSLSSLsLL', 'SLLSLSLSSLSL', // 1981–1985
    'SLLSLLSLSLSS', 'LSLLSLsLLSLSL', 'SSLSLSLLSLLS', 'LSSLSLSLLSLL', 'SLSSLsSLLSLLL', // 1986–1990
    'SLSSLSSLSLLL', 'SLLSSLSSLSLL', 'SLLsLSLSSLSLS', 'LLLSLSLSSLSL', 'SLLSLLSLsLSSL', // 1991–1995
    'SLSLLSLSLLSL', 'SSLSLSLLSLLS', 'LSSLSsLLSLLLS', 'LSSLSSLSLLLS', 'LLSSLSSLSLLS', // 1996–2000
    'LLLSsLSSLSLSL', 'LLSLSLSSLSLS', 'LLSLLSLSSLSL', 'SLsLLSLSLSLSL', 'SLSLSLLSLLSS', // 2001–2005
    'LSLSLSLsLLSLL', 'SSLSSLSLLLSL', 'LSSLSSLSLLSL', 'LLSSLsSLSLSLL', 'LSLSLSSLSLSL', // 2006–2010
    'LSLLSLSSLSLS', 'LSLlLSLSSLSLS', 'LSLLSLSLSLSL', 'SLSLSLSLLsLSL', 'SLSSLSLLLSLS', // 2011–2015
    'LSLSSLSLLSLL', 'SLSLSsLSLSLLL', 'SLSLSSLSLSLL', 'LSLSLSSLSLSL', 'LSLLsLSSLSLSL', // 2016–2020
    'SLLSLSLSLSLS', 'LSLSLLSLSLSL', 'SLsLSLSLLSLSL', 'SLSSLSLLSLLS', 'LSLSSLsLSLLLS', // 2021–2025
    'LSLSSLSLSLLL', 'SLSLSSLSSLLL', 'SLLSLsSLSSLLS', 'LLSLLSSLSSLL', 'SLSLLSLSLSLS', // 2026–2030
    'LSLsLSLLSLSLS', 'LSSLSLLSLLSL', 'SLSSLSLSLLLsL', 'SLSSLSLSLLLS', 'LSLSSLSSLLSL', // 2031–2035
    'LLSLSSlSSLLSL', 'LLSLSSLSSLSL', 'LLSLSLSLSSLS', 'LLSLLsLSLSLSS', 'LSLLSLLSLSLS', // 2036–2040
    'LSSLSLLSLLSL', 'SLsSLSLSLLSLL', 'SLSSLSSLLSLL', 'LSLSSLSsLSLLL', 'LSLSSLSSLSLL', // 2041–2045
    'LSLLSSLSSLSL', 'LSLLSlSLSSLSL', 'SLLSLLSLSLSS', 'LSLSLLSLLSLS', 'LSSlSLSLLSLL'  // 2046–2050
  ];

  function lunarMonthLength(code) {
    return code.toUpperCase() === 'S' ? 29 : 30;
  }

  // 각 음력 해의 설날을 양력 절대일로 색인한다. 음력 1921년 1월 1일 = 양력 1921년 2월 8일.
  var lunarNewYearDays = [];
  var nextLunarYear = daysFromCivil(1921, 2, 8);
  LUNAR_YEARS.forEach(function (months) {
    lunarNewYearDays.push(nextLunarYear);
    for (var i = 0; i < months.length; i++) nextLunarYear += lunarMonthLength(months[i]);
  });

  function lunarToSolar(year, month, day, isLeapMonth) {
    var index = year - LUNAR_FIRST_YEAR;
    if (!Number.isInteger(year) || index < 0 || index >= LUNAR_YEARS.length) {
      throw new Error('lunar_out_of_range');
    }
    if (!Number.isInteger(month) || month < 1 || month > 12 ||
        !Number.isInteger(day) || day < 1 || day > 30) throw new Error('bad_lunar_date');
    if (isLeapMonth === undefined) isLeapMonth = false;
    if (typeof isLeapMonth !== 'boolean') throw new Error('invalid_leap_month');
    // KASI 서비스의 마지막 날짜는 양력 2050-12-31(음력 2050-11-18)이다.
    if (year === 2050 && (month > 11 || (month === 11 && day > 18))) throw new Error('lunar_out_of_range');

    var months = LUNAR_YEARS[index], start = lunarNewYearDays[index], number = 0;
    for (var i = 0; i < months.length; i++) {
      var code = months.charAt(i), leap = code === code.toLowerCase();
      if (!leap) number++;
      var length = lunarMonthLength(code);
      if (number === month && leap === isLeapMonth) {
        if (day > length) throw new Error('bad_lunar_date');
        var solar = civilFromDays(start + day - 1);
        return { year: solar.y, month: solar.m, day: solar.d };
      }
      start += length;
    }
    throw new Error('invalid_leap_month');
  }

  function shiftCivil(y, m, d, h, mi, delta) {
    var total = daysFromCivil(y, m, d) * 1440 + h * 60 + mi + delta;
    var dd = Math.floor(total / 1440);
    var rest = total - dd * 1440;
    var c = civilFromDays(dd);
    return { y: c.y, m: c.m, d: c.d, h: Math.floor(rest / 60), mi: rest % 60 };
  }

  function jieMinutes(year, i) {
    var off = (year - START_YEAR) * 48 + i * 4;
    return b36(JIEQI_B36.substr(off, 4));
  }

  function jieAbs(year, i) {
    return (daysFromCivil(year, 1, 1) - ORIGIN) * 1440 + jieMinutes(year, i);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // 마지막으로 지난 절(節)을 찾는다.
  function lastJie(abs) {
    var y = START_YEAR + Math.floor(abs / (1440 * 365.2425));
    if (y < START_YEAR) y = START_YEAR;
    if (y > END_YEAR) y = END_YEAR;
    var best = null, yy, i, t;
    for (yy = Math.max(START_YEAR, y - 1); yy <= Math.min(END_YEAR, y + 1); yy++) {
      for (i = 0; i < 12; i++) {
        t = jieAbs(yy, i);
        if (t <= abs && (!best || t > best.abs)) best = { abs: t, year: yy, index: i };
      }
    }
    return best;
  }

  function tenGod(dayGan, otherGan) {
    var de = GAN_ELEM[dayGan], oe = GAN_ELEM[otherGan];
    var samePolarity = (dayGan % 2) === (otherGan % 2);
    var rel = (oe - de + 5) % 5;
    // 0 같은 오행, 1 내가 생함, 2 내가 극함, 3 나를 극함, 4 나를 생함
    if (rel === 0) return samePolarity ? '비견' : '겁재';
    if (rel === 1) return samePolarity ? '식신' : '상관';
    if (rel === 2) return samePolarity ? '편재' : '정재';
    if (rel === 3) return samePolarity ? '편관' : '정관';
    return samePolarity ? '편인' : '정인';
  }

  var TWELVE_STAGE = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  var STAGE_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; // 일간별 장생 지지

  function twelveStage(dayGan, zhi) {
    var start = STAGE_START[dayGan];
    var step = dayGan % 2 === 0 ? 1 : -1;
    var idx = ((zhi - start) * step + 120) % 12;
    return TWELVE_STAGE[idx];
  }

  var DOHWA = { 2: 3, 6: 3, 10: 3, 8: 9, 0: 9, 4: 9, 5: 6, 9: 6, 1: 6, 11: 0, 3: 0, 7: 0 };
  // 삼합국 기준: 寅午戌→卯, 申子辰→酉, 巳酉丑→午, 亥卯未→子
  var DOHWA_MAP = { '2,6,10': 3, '8,0,4': 9, '5,9,1': 6, '11,3,7': 0 };
  var YEOKMA_MAP = { '2,6,10': 8, '8,0,4': 2, '5,9,1': 11, '11,3,7': 5 };
  var HWAGAE_MAP = { '2,6,10': 10, '8,0,4': 4, '5,9,1': 1, '11,3,7': 7 };

  function samhap(zhi) {
    var groups = [[2, 6, 10], [8, 0, 4], [5, 9, 1], [11, 3, 7]];
    for (var i = 0; i < groups.length; i++) if (groups[i].indexOf(zhi) >= 0) return groups[i].join(',');
    return null;
  }
  var CHEONEUL = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [0, 8], [5, 2], [4, 2]];
  // 甲戊庚→丑未, 乙己→子申, 丙丁→亥酉, 辛→寅午, 壬癸→巳卯
  var CHUNG = { '0,6': 1, '6,0': 1, '1,7': 1, '7,1': 1, '2,8': 1, '8,2': 1, '3,9': 1, '9,3': 1, '4,10': 1, '10,4': 1, '5,11': 1, '11,5': 1 };
  var HYEONG = { '2,5': 1, '5,2': 1, '2,8': 1, '8,2': 1, '5,8': 1, '8,5': 1, '1,10': 1, '10,1': 1, '1,7': 1, '7,1': 1, '7,10': 1, '10,7': 1, '0,3': 1, '3,0': 1 };
  var PA = { '0,9': 1, '9,0': 1, '1,4': 1, '4,1': 1, '2,11': 1, '11,2': 1, '3,6': 1, '6,3': 1, '5,8': 1, '8,5': 1, '7,10': 1, '10,7': 1 };

  function compute(o) {
    var isLunar = o.calendar === 'lunar';
    var birth = isLunar ? lunarToSolar(o.year, o.month, o.day, o.isLeapMonth) : o;
    var y = birth.year, m = birth.month, d = birth.day;
    var hasTime = o.hour !== null && o.hour !== undefined && o.hour !== '';
    var h = hasTime ? Number(o.hour) : null;
    var mi = hasTime ? Number(o.minute || 0) : 0;
    var adjust = 0, lng = o.lng;
    if (o.trueSolar && hasTime && typeof lng === 'number') {
      adjust = Math.round((lng - 135) * 4);
      if (adjust !== 0) {
        var s = shiftCivil(y, m, d, h, mi, adjust);
        y = s.y; m = s.m; d = s.d; h = s.h; mi = s.mi;
      }
    }

    if (!(y >= START_YEAR + 1 && y <= END_YEAR - 1)) throw new Error('out_of_range');
    if (!(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) throw new Error('bad_date');
    var probe = new Date(Date.UTC(y, m - 1, d));
    if (probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) throw new Error('bad_date');
    if (hasTime && (!(h >= 0 && h <= 23) || !(mi >= 0 && mi <= 59))) throw new Error('bad_time');

    var abs = (daysFromCivil(y, m, d) - ORIGIN) * 1440 + (hasTime ? h * 60 + mi : 0);
    var jie = lastJie(abs);
    if (!jie) throw new Error('out_of_range');

    // 연주: 입춘 이후면 그 해, 이전이면 전년
    var sajuYear = jie.index >= 1 ? jie.year : jie.year - 1;
    // 1월 초(소한 전)는 전년 대설 구간이라 lastJie가 전년 대설을 잡는다. 그때도 sajuYear는 전년.
    var yearGan = ((sajuYear - 4) % 10 + 10) % 10;
    var yearZhi = ((sajuYear - 4) % 12 + 12) % 12;

    // 월주
    var monthZhi = JIE_MONTH_ZHI[jie.index];
    var monthOffset = ((monthZhi - 2) + 12) % 12;
    var monthGan = (yearGan * 2 + 2 + monthOffset) % 10;

    // 일주 (조자시: 23시부터 다음 날)
    var dayNumber = daysFromCivil(y, m, d) + 2440588;
    if (hasTime && h >= 23) dayNumber += 1;
    var dayIdx = ((dayNumber + 49) % 60 + 60) % 60;
    var dayGan = dayIdx % 10, dayZhi = dayIdx % 12;

    // 시주
    var hourGan = null, hourZhi = null;
    if (hasTime) {
      hourZhi = Math.floor(((h + 1) % 24) / 2);
      hourGan = (dayGan * 2 + hourZhi) % 10;
    }

    var pillars = [
      { key: 'year', label: '연주', gan: yearGan, zhi: yearZhi },
      { key: 'month', label: '월주', gan: monthGan, zhi: monthZhi },
      { key: 'day', label: '일주', gan: dayGan, zhi: dayZhi }
    ];
    if (hasTime) pillars.push({ key: 'hour', label: '시주', gan: hourGan, zhi: hourZhi });

    var counts = [0, 0, 0, 0, 0], yang = 0, yin = 0;
    pillars.forEach(function (p) {
      counts[GAN_ELEM[p.gan]] += 1;
      counts[ZHI_ELEM[p.zhi]] += 1;
      if (p.gan % 2 === 0) yang++; else yin++;
      if (p.zhi % 2 === 0) yang++; else yin++;
    });

    var sorted = counts.map(function (v, i) { return { i: i, v: v }; }).sort(function (a, b) { return b.v - a.v; });
    var strong = sorted[0].i;
    var weakest = sorted[sorted.length - 1].v;
    var missing = counts.map(function (v, i) { return v === 0 ? i : -1; }).filter(function (i) { return i >= 0; });
    var weak = sorted.filter(function (s) { return s.v <= 1; }).map(function (s) { return s.i; });

    var tenGods = {
      year: tenGod(dayGan, yearGan),
      month: tenGod(dayGan, monthGan),
      day: '일간',
      hour: hasTime ? tenGod(dayGan, hourGan) : null
    };
    var zhiTenGods = {
      year: tenGod(dayGan, ZHI_MAIN_GAN[yearZhi]),
      month: tenGod(dayGan, ZHI_MAIN_GAN[monthZhi]),
      day: tenGod(dayGan, ZHI_MAIN_GAN[dayZhi]),
      hour: hasTime ? tenGod(dayGan, ZHI_MAIN_GAN[hourZhi]) : null
    };

    var df = dayGan, gz = dayZhi;
    var sinsal = [];
    var dohwaZhi = DOHWA_MAP[samhap(gz)];
    pillars.forEach(function (p, idx) {
      if (idx === 2) return;
      if (p.zhi === dohwaZhi) sinsal.push({ name: '도화', where: p.label, zhi: p.zhi });
      if (p.zhi === YEOKMA_MAP[samhap(gz)]) sinsal.push({ name: '역마', where: p.label, zhi: p.zhi });
      if (p.zhi === HWAGAE_MAP[samhap(gz)]) sinsal.push({ name: '화개', where: p.label, zhi: p.zhi });
    });
    var ce = CHEONEUL[df];
    pillars.forEach(function (p, idx) {
      if (idx === 2) return;
      if (ce.indexOf(p.zhi) >= 0) sinsal.push({ name: '천을귀인', where: p.label, zhi: p.zhi });
    });

    var stages = {
      year: twelveStage(df, yearZhi),
      month: twelveStage(df, monthZhi),
      day: twelveStage(df, dayZhi),
      hour: hasTime ? twelveStage(df, hourZhi) : null
    };

    var seun = { year: 2027, gan: ((2027 - 4) % 10 + 10) % 10, zhi: ((2027 - 4) % 12 + 12) % 12 };
    seun.label = GAN[seun.gan] + ZHI[seun.zhi];
    seun.tenGod = tenGod(dayGan, seun.gan);
    seun.sinsal = [];
    if (seun.zhi === dohwaZhi) seun.sinsal.push('도화');
    if (seun.zhi === YEOKMA_MAP[samhap(gz)]) seun.sinsal.push('역마');
    if (seun.zhi === HWAGAE_MAP[samhap(gz)]) seun.sinsal.push('화개');
    if (ce.indexOf(seun.zhi) >= 0) seun.sinsal.push('천을귀인');
    seun.chung = pillars.filter(function (p) { return CHUNG[p.zhi + ',' + seun.zhi]; }).map(function (p) { return p.label; });
    seun.hyeong = pillars.filter(function (p) { return HYEONG[p.zhi + ',' + seun.zhi]; }).map(function (p) { return p.label; });
    seun.pa = pillars.filter(function (p) { return PA[p.zhi + ',' + seun.zhi]; }).map(function (p) { return p.label; });

    var dayIdxPos = 2;
    var chart = {
      input: { name: o.name || '', gender: o.gender || 'none', year: birth.year, month: birth.month, day: birth.day, hour: hasTime ? Number(o.hour) : null, minute: hasTime ? Number(o.minute || 0) : 0, lng: typeof lng === 'number' ? lng : null, trueSolar: !!o.trueSolar },
      adjusted: adjust,
      adjustedTime: hasTime ? { y: y, m: m, d: d, hour: h, minute: mi } : null,
      hasTime: hasTime,
      solar: { y: y, m: m, d: d },
      jie: { name: JIE_NAME[jie.index], year: jie.year, abs: jie.abs },
      sajuYear: sajuYear,
      pillars: pillars,
      pillarsKo: pillars.map(function (p) { return GAN_KO[p.gan] + ZHI_KO[p.zhi]; }),
      ganji: pillars.map(function (p) { return GAN[p.gan] + ZHI[p.zhi]; }).join(' '),
      dayMaster: { gan: dayGan, zhi: dayZhi, elem: GAN_ELEM[dayGan], yin: dayGan % 2 === 1, ko: GAN_KO[dayGan], hanja: GAN[dayGan] },
      counts: counts, yang: yang, yin: yin,
      strongElem: strong, weakElems: weak, missingElems: missing,
      tenGods: tenGods, zhiTenGods: zhiTenGods,
      stages: stages,
      sinsal: sinsal,
      seun: seun,
      relations: { chung: seun.chung, hyeong: seun.hyeong, pa: seun.pa },
      animal: ZHI_ANIMAL[yearZhi],
      _dayIdxPos: dayIdxPos
    };
    if (isLunar) {
      chart.inputLunar = { year: o.year, month: o.month, day: o.day, isLeapMonth: o.isLeapMonth === true };
    }
    return chart;
  }

  /* ── 무료 리포트 ───────────────────────────────────────────── */

  var DAY_MASTER = {
    0: { name: '큰 나무', tone: '곧게 자라는 사람',
      lines: ['네 중심에는 하늘로 곧게 뻗는 나무가 서 있어요. 옆으로 휘어서 편해지는 길보다, 한 번 정한 방향을 끝까지 밀고 가는 쪽을 택합니다.',
        '그래서 처음 만난 사람에게는 "이 사람은 흔들리지 않겠다"는 인상을 줍니다. 대신 휘어야 할 순간에도 버티다가 혼자 뻣뻣해질 때가 있어요.',
        '네가 무너질 때는 대개 싸워서가 아니라, 아무도 네 뻗은 방향을 알아주지 않을 때입니다.'] },
    1: { name: '담쟁이', tone: '어디서든 살아남는 사람',
      lines: ['네 중심에는 벽을 타고 오르는 담쟁이가 있어요. 딱딱한 돌담도 결국 덮어 버리는 쪽이라, 정면으로 부딪히기보다 틈을 찾아 스며듭니다.',
        '사람들은 너를 부드럽다다고 말하지만, 그건 약해서가 아니라 이기는 방법이 다르기 때문이에요. 살아남는 감각이 남들보다 한 발 빠릅니다.',
        '다만 너무 오래 휘어 있으면, 정작 네가 어디로 가고 싶은지 잊어버릴 수 있어요.'] },
    2: { name: '한낮의 해', tone: '켜면 환해지는 사람',
      lines: ['네 중심에는 정오의 해가 떠 있어요. 존재감이 먼저 도착하는 사람이라, 들어가면 방 안 온도가 바뀝니다.',
        '좋아하는 것도 싫어하는 것도 얼굴에 다 쓰여 있어서 사람들이 너를 편하게 읽어요. 뒤에서 계산하는 걸 잘 못 합니다.',
        '대신 인정받지 못하면 그 밝음이 갑자기 꺼진 것처럼 보여요. 네 우울은 조용하지가 않습니다.'] },
    3: { name: '촛불', tone: '한 사람에게만 밝은 사람',
      lines: ['네 중심에는 촛불이 있어요. 넓게 비추기보다, 가까이 있는 한 사람을 또렷하게 비춥니다.',
        '말수는 적어도 눈은 많아요. 상대가 말하지 않은 것까지 먼저 알아채서, 가끔 그것 때문에 더 상처받습니다.',
        '조용해 보이지만 한 번 마음먹으면 불꽃이 바람을 이겨내듯 끝까지 갑니다. 고집이 세다는 말을 들을 만해요.'] },
    4: { name: '큰 산', tone: '버티는 사람',
      lines: ['네 중심에는 산이 있어요. 급하게 움직이지 않지만, 한번 자리를 잡으면 그 자리가 기준점이 됩니다.',
        '사람들은 너에게 기대는 걸 편해해요. 흔들리지 않을 것 같으니까요. 실제로 네가 무너지는 일은 남들 눈에 잘 안 보입니다.',
        '다만 산은 혼자 옮겨 다니지 못해요. 바꿔야 할 때도 그 자리를 지키고 싶어 하는 게 네 약점입니다.'] },
    5: { name: '논밭', tone: '실속을 챙기는 사람',
      lines: ['네 중심에는 곡식이 자라는 밭이 있어요. 허투루 쓰는 법이 없고, 뭐든 쌓아서 남기는 쪽을 좋아합니다.',
        '사람 좋게 보이면서도 손해 보는 계산은 확실히 피해요. 그래서 가까운 사람에게는 야무지다, 먼 사람에게는 알 수 없다는 말을 같이 듣습니다.',
        '네가 지치는 지점은 늘 비슷해요. 애쓴 만큼 돌아오지 않는다고 느낄 때.'] },
    6: { name: '칼', tone: '끊어 내는 사람',
      lines: ['네 중심에는 잘 벼린 칼이 있어요. 애매한 걸 못 견뎌서, 결론이 안 나면 네가 결론을 냅니다.',
        '의리와 규칙이 분명해서 사람들이 너를 믿어요. 다만 그 칼이 가끔 사람을 향해요. 맞는 말을 틀린 타이밍에 꺼내는 편입니다.',
        '네가 후회하는 말은 대개 거짓말이 아니라, 너무 정확했던 말이에요.'] },
    7: { name: '보석', tone: '결을 따지는 사람',
      lines: ['네 중심에는 세공된 보석이 있어요. 대충 넘기는 걸 싫어하고, 눈에 띄는 디테일을 남들보다 먼저 봅니다.',
        '감각이 좋아서 무엇이 촌스러운지, 무엇이 진짜인지 빨리 알아채요. 그 대신 자기한테도 그 잣대를 그대로 들이댑니다.',
        '칭찬을 받아도 오래 못 믿는 편이에요. 스스로 납득해야만 인정하는 성격입니다.'] },
    8: { name: '큰 강', tone: '흐르게 하는 사람',
      lines: ['네 중심에는 큰 강이 흘러요. 막히면 돌아가고, 모이면 크게 밀어냅니다. 사람을 담는 그릇이 넓습니다.',
        '계획을 세우는 데 능하고, 판이 커져도 겁내지 않아요. 다만 흐르는 물이라 지금 있는 자리에 오래 붙어 있기 어려워합니다.',
        '네가 무서워하는 건 멈추는 일이에요. 아무 일도 안 일어나는 시간을 견디지 못합니다.'] },
    9: { name: '비', tone: '스며드는 사람',
      lines: ['네 중심에는 가는 비가 있어요. 소리는 작은데, 오래 내리면 결국 다 젖어 있습니다.',
        '분위기를 먼저 읽고 상대의 감정에 맞춰 말을 고르는 사람이라, 함께 있으면 편하다는 말을 자주 듣습니다.',
        '대신 네가 원하는 걸 말할 차례에는 자꾸 비켜서요. 안 말해도 알아주길 바라는 마음이 큽니다.'] }
  };

  var TEN_GOD_FACE = {
    비견: '처음 만난 사람과 남의 사람을 금방 가르는 편이라, 한 번 내 편이라고 정하면 끝까지 갑니다. 그만큼 내 편이 아닌 사람에게는 선을 긋는 게 빨라요.',
    겁재: '경쟁이 걸리면 갑자기 눈이 살아나는 사람입니다. 남에게 지는 걸 싫어하지만, 그 에너지가 없으면 오히려 의욕이 안 나요.',
    식신: '그 자리에 있는 것만으로 분위기를 풀어 놓는 사람입니다. 맛있는 것, 재미있는 것을 아는 감각이 좋아서 사람이 자연스럽게 모입니다.',
    상관: '말과 재주로 판을 흔드는 사람입니다. 앞에 나서서 설명하고 웃기는 데 능하고, 답답한 규칙을 보면 참지 못합니다.',
    편재: '기회가 보이면 몸이 먼저 움직이는 사람입니다. 사람을 다루는 감각이 좋아서 영업이나 판을 키우는 자리에 어울립니다.',
    정재: '맡은 걸 조용히 끝까지 해내는 사람입니다. 화려하진 않아도 주변에서 "이 사람이면 믿는다"는 평가를 듣습니다.',
    편관: '압박이 걸릴 때 오히려 힘이 나는 사람입니다. 편한 자리에서는 무기력하고, 쫓기는 자리에서 진짜 실력이 나옵니다.',
    정관: '반듯하고 기준이 분명한 사람입니다. 약속과 절차를 가볍게 넘기지 않아서, 조직에서는 믿음직하고 가끔은 답답한 사람이 됩니다.',
    편인: '남들이 안 보는 각도로 사물을 보는 사람입니다. 직감이 좋고 혼자 있는 시간에 힘을 얻습니다.',
    정인: '배우고 정리해서 자기 것으로 만드는 힘이 있습니다. 감정적으로 급하게 밀기보다 근거와 순서를 챙깁니다.'
  };

  var TEN_GOD_INNER = {
    비견: '가까운 사이에서는 서로의 영역을 확실히 지키려 합니다. 붙어 있는 것보다 나란히 있는 게 편한 사람이에요.',
    겁재: '좋아하는 사람에게도 경쟁심이 올라옵니다. 그 사람이 더 잘되면 축하하면서도, 속으로 한 번 계산을 해요.',
    식신: '좋아하는 사람에게는 편안함을 먼저 줍니다. 같이 밥 먹고 웃는 시간이 애정의 단위인 사람입니다.',
    상관: '표현이 확실합니다. 애정도 말로 하고, 서운함도 말로 해요. 대신 말이 먼저 나가서 후회할 때가 있습니다.',
    편재: '관계에서도 선택지가 많다고 느끼는 편입니다. 한 사람에게 정박하기까지 시간이 걸리고, 그 전에는 자유를 중시합니다.',
    정재: '좋아하면 오래 갑니다. 관계를 관리하고 챙기는 쪽이라, 헌신적이지만 상대가 그걸 당연하게 여기면 크게 다칩니다.',
    편관: '상대에게 긴장을 만드는 사람입니다. 쉽게 마음을 열지 않아서 오히려 상대가 더 파고들게 됩니다.',
    정관: '관계에도 기준이 있습니다. 이 사람은 이래야 한다는 그림이 있어서, 그 틀에서 벗어나는 행동에 예민합니다.',
    편인: '가까워질수록 혼자만의 방이 필요합니다. 붙잡으려는 사람에게는 갑자기 멀어지는 것처럼 보입니다.',
    정인: '돌봄을 주고받는 걸 중요하게 여깁니다. 상대가 힘들 때 옆에 남아 있는 쪽이에요.'
  };

  var ELEM_STRONG = {
    0: '목이 넘치는 사주라 추진력과 고집이 함께 강합니다. 시작하는 힘은 좋은데 벌려 놓은 일을 혼자 다 떠안기 쉬워요.',
    1: '화가 넘치는 사주라 열정과 표현이 앞섭니다. 드러내는 힘이 좋은 대신 감정의 기복이 그대로 밖으로 나옵니다.',
    2: '토가 넘치는 사주라 안정과 신용이 강합니다. 버티는 힘은 좋은데, 바꿔야 할 때도 그대로 두고 싶어 합니다.',
    3: '금이 넘치는 사주라 판단과 결단이 빠릅니다. 정리하는 힘은 좋은데, 사람 사이까지 정리해 버릴 때가 있어요.',
    4: '수가 넘치는 사주라 생각과 감각이 깊습니다. 흐름을 읽는 힘은 좋은데, 결정을 미루다 기회를 놓치기도 합니다.'
  };
  var ELEM_WEAK = {
    0: '목이 약해서 스스로 방향을 세우는 힘이 남들보다 늦게 옵니다. 남이 정해 준 판에서 잘하고, 스스로 시작할 때는 오래 망설여요.',
    1: '화가 약해서 감정을 밖으로 밀어내는 힘이 부족합니다. 속으로는 뜨거운데 표현이 늦어서 오해를 사기 쉬워요.',
    2: '토가 약해서 중간에서 버티는 힘이 약합니다. 쉽게 흥분하고 쉽게 지치며, 생활의 리듬이 무너지면 회복이 느립니다.',
    3: '금이 약해서 끊어 내는 데 시간이 걸립니다. 정리해야 할 관계를 오래 붙들고, 결론을 미루다 더 복잡해지곤 해요.',
    4: '수가 약해서 쉬는 법을 모릅니다. 감정을 식히는 시간이 부족해서, 화가 나면 그 자리에서 다 써 버립니다.'
  };

  function sunshinLine(chart) {
    var s = chart.sinsal.filter(function (x) { return x.name === '도화'; });
    var y = chart.sinsal.filter(function (x) { return x.name === '역마'; });
    var c = chart.sinsal.filter(function (x) { return x.name === '천을귀인'; });
    var out = [];
    if (s.length) out.push('원국에 도화가 ' + s.length + '개 있습니다(' + s.map(function (x) { return x.where; }).join(', ') + '). 사람을 끄는 힘이 타고났고, 그 힘이 일이 되는 자리도 있습니다.');
    if (y.length) out.push('역마가 ' + y.length + '개라 한자리에 오래 머무는 삶보다 이동하면서 커지는 쪽입니다.');
    if (c.length) out.push('천을귀인이 ' + c.length + '개 있습니다. 큰일이 생겨도 결정적인 순간에 도와주는 사람이 나타나는 자리예요.');
    return out;
  }

  function buildFree(chart) {
    var dm = chart.dayMaster;
    var master = DAY_MASTER[dm.gan];
    var qi = ELEM[chart.strongElem];
    var missing = chart.missingElems.map(function (i) { return ELEM[i]; });
    var weak = chart.weakElems.filter(function (i) { return i !== chart.strongElem; });
    var sections = [];

    sections.push({
      id: 'palja',
      label: '사주 원국',
      title: GAN[dm.gan] + ZHI[dm.zhi] + '일, ' + chart.animal + '띠',
      body: '태어난 해 ' + GAN[chart.pillars[0].gan] + ZHI[chart.pillars[0].zhi] + ', 태어난 달 ' + GAN[chart.pillars[1].gan] + ZHI[chart.pillars[1].zhi] +
        ', 태어난 날 ' + GAN[chart.pillars[2].gan] + ZHI[chart.pillars[2].zhi] +
        (chart.hasTime ? ', 태어난 시각 ' + GAN[chart.pillars[3].gan] + ZHI[chart.pillars[3].zhi] : '') + '. ' +
        (chart.hasTime ? '여덟 글자 중 ' : '여섯 글자 중 ') + '양이 ' + chart.yang + '개, 음이 ' + chart.yin + '개입니다.'
    });

    sections.push({
      id: 'ohaeng',
      label: '오행 분포',
      title: qi + (qi === '토' || qi === '금' ? '이' : '가') + ' 가장 강한 사주',
      body: ELEM_STRONG[chart.strongElem] + (weak.length ? ' ' + ELEM_WEAK[weak[0]] : '') + (missing.length ? ' ' + missing.join('·') + '은 원국에 아예 없어서, 그 자리는 평생 다른 사람이나 환경으로 채우게 됩니다.' : ''),
      counts: chart.counts
    });

    sections.push({
      id: 'ilgan',
      label: '일간 캐릭터',
      title: GAN[dm.gan] + ' ' + dm.ko + ', ' + master.name,
      body: master.lines.join(' ')
    });

    sections.push({
      id: 'gyeot',
      label: '겉성격',
      title: '사람들이 보는 너',
      body: '월지에 ' + chart.zhiTenGods.month + '이 앉아 있습니다. ' + TEN_GOD_FACE[chart.zhiTenGods.month]
    });

    sections.push({
      id: 'sok',
      label: '속성격',
      title: '가까운 사람이 아는 너',
      body: '일지에 ' + chart.zhiTenGods.day + '이 앉아 있습니다. ' + TEN_GOD_INNER[chart.zhiTenGods.day]
    });

    var extra = sunshinLine(chart);
    if (extra.length) {
      sections.push({ id: 'sinsal', label: '타고난 살', title: '원국에 새겨진 것', body: extra.join(' ') });
    }

    var s = chart.seun;
    var jae = 0, sik = 0;
    [chart.tenGods.year, chart.tenGods.month, chart.tenGods.hour, chart.zhiTenGods.year, chart.zhiTenGods.month, chart.zhiTenGods.day, chart.zhiTenGods.hour].forEach(function (t) {
      if (t === '편재' || t === '정재') jae++;
      if (t === '식신' || t === '상관') sik++;
    });
    var rels = [];
    if (s.chung.length) rels.push('충');
    if (s.hyeong.length) rels.push('형');
    if (s.pa.length) rels.push('파');

    var teasers = [
      { no: 1, title: '무너질 때는 늘 같은 자리에서 무너진다', teaser: '일지의 운성은 ' + chart.stages.day + '입니다. 무너지는 지점도 여기서 갈립니다.', adult: false },
      { no: 2, title: '이 사람 앞에서만 무너지는 이유', teaser: '일지에 ' + chart.zhiTenGods.day + '이 앉았습니다. 끌리는 사람의 유형이 여기서 정해집니다.', adult: true },
      { no: 3, title: '2027년, 인연이 들어오는 문', teaser: '2027년은 ' + s.label + '(' + GAN_KO[s.gan] + ZHI_KO[s.zhi] + ')년, 세운의 글자는 ' + s.tenGod + '입니다.' + (s.sinsal.indexOf('도화') >= 0 ? ' 도화가 함께 들어옵니다.' : ''), adult: false },
      { no: 4, title: '돈이 들어오는 통로는 하나가 아니다', teaser: '재성 ' + jae + '개, 식상 ' + sik + '개. 돈이 붙는 자리와 새는 자리가 다릅니다.', adult: false },
      { no: 5, title: '3년 안에 뜨는 일은 따로 있다', teaser: '월지의 ' + chart.zhiTenGods.month + '이 사회에서 네가 보이는 방식입니다.', adult: false },
      { no: 6, title: '2027년에 하면 안 되는 선택', teaser: rels.length ? '2027년 세운과 ' + rels.join('·') + '이 걸립니다.' : '2027년에 조심할 자리는 사람이 아니라 타이밍입니다.', adult: false },
      { no: 7, title: '2027, 2028, 2029에 벌어지는 일', teaser: '3년 중 판이 바뀌는 해는 2027년입니다.', adult: false },
      { no: 8, title: '여덟 글자를 하나씩 읽으면', teaser: '네 자리가 각각 다른 인생 구간을 맡고 있습니다.', adult: false },
      { no: 9, title: '이번 달에 할 것 하나, 그만둘 것 하나', teaser: '당장 손에 잡히는 한 가지만 짚어 줍니다.', adult: false }
    ];

    return {
      chart: chart,
      hero: { name: chart.input.name, ganji: chart.ganji, master: GAN[dm.gan] + ' ' + dm.ko, masterName: master.name, tone: master.tone },
      sections: sections,
      teasers: teasers,
      price: { list: 19900, now: 9900 }
    };
  }

  var api = {
    VERSION: '1.1.0',
    compute: compute,
    lunarToSolar: lunarToSolar,
    buildFree: buildFree,
    tenGod: tenGod,
    twelveStage: twelveStage,
    samhap: samhap,
    data: { GAN: GAN, ZHI: ZHI, GAN_KO: GAN_KO, ZHI_KO: ZHI_KO, ELEM: ELEM, ELEM_HANJA: ELEM_HANJA, ELEM_COLOR: ELEM_COLOR, GAN_ELEM: GAN_ELEM, ZHI_ELEM: ZHI_ELEM, ZHI_MAIN_GAN: ZHI_MAIN_GAN, ZHI_ANIMAL: ZHI_ANIMAL, JIE_NAME: JIE_NAME },
    text: { DAY_MASTER: DAY_MASTER, TEN_GOD_FACE: TEN_GOD_FACE, TEN_GOD_INNER: TEN_GOD_INNER, ELEM_STRONG: ELEM_STRONG, ELEM_WEAK: ELEM_WEAK }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SajuEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
