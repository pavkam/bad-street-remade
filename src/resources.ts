import spriteArtwork from 'badstr:actor-artwork';
import { ARTWORK_COUNTS } from './data/artwork.js';
import { requiredAt } from './game/encoding.js';

// City and screen artwork use individual source bitmaps.
import tiles0 from '../assets/graphics/city/tile-000.bmp';
import tiles1 from '../assets/graphics/city/tile-001.bmp';
import tiles2 from '../assets/graphics/city/tile-002.bmp';
import tiles3 from '../assets/graphics/city/tile-003.bmp';
import tiles4 from '../assets/graphics/city/tile-004.bmp';
import tiles5 from '../assets/graphics/city/tile-005.bmp';
import tiles6 from '../assets/graphics/city/tile-006.bmp';
import tiles7 from '../assets/graphics/city/tile-007.bmp';
import tiles8 from '../assets/graphics/city/tile-008.bmp';
import tiles9 from '../assets/graphics/city/tile-009.bmp';
import tiles10 from '../assets/graphics/city/tile-010.bmp';
import tiles11 from '../assets/graphics/city/tile-011.bmp';
import tiles12 from '../assets/graphics/city/tile-012.bmp';
import tiles13 from '../assets/graphics/city/tile-013.bmp';
import tiles14 from '../assets/graphics/city/tile-014.bmp';
import tiles15 from '../assets/graphics/city/tile-015.bmp';
import tiles16 from '../assets/graphics/city/tile-016.bmp';
import tiles17 from '../assets/graphics/city/tile-017.bmp';
import tiles18 from '../assets/graphics/city/tile-018.bmp';
import tiles19 from '../assets/graphics/city/tile-019.bmp';
import tiles20 from '../assets/graphics/city/tile-020.bmp';
import tiles21 from '../assets/graphics/city/tile-021.bmp';
import tiles22 from '../assets/graphics/city/tile-022.bmp';
import tiles23 from '../assets/graphics/city/tile-023.bmp';
import tiles24 from '../assets/graphics/city/tile-024.bmp';
import tiles25 from '../assets/graphics/city/tile-025.bmp';
import tiles26 from '../assets/graphics/city/tile-026.bmp';
import tiles27 from '../assets/graphics/city/tile-027.bmp';
import tiles28 from '../assets/graphics/city/tile-028.bmp';
import tiles29 from '../assets/graphics/city/tile-029.bmp';
import tiles30 from '../assets/graphics/city/tile-030.bmp';
import tiles31 from '../assets/graphics/city/tile-031.bmp';
import tiles32 from '../assets/graphics/city/tile-032.bmp';
import tiles33 from '../assets/graphics/city/tile-033.bmp';
import tiles34 from '../assets/graphics/city/tile-034.bmp';
import tiles35 from '../assets/graphics/city/tile-035.bmp';
import tiles36 from '../assets/graphics/city/tile-036.bmp';
import tiles37 from '../assets/graphics/city/tile-037.bmp';
import tiles38 from '../assets/graphics/city/tile-038.bmp';
import tiles39 from '../assets/graphics/city/tile-039.bmp';
import tiles40 from '../assets/graphics/city/tile-040.bmp';
import tiles41 from '../assets/graphics/city/tile-041.bmp';
import tiles42 from '../assets/graphics/city/tile-042.bmp';
import tiles43 from '../assets/graphics/city/tile-043.bmp';
import tiles44 from '../assets/graphics/city/tile-044.bmp';
import tiles45 from '../assets/graphics/city/tile-045.bmp';
import tiles46 from '../assets/graphics/city/tile-046.bmp';
import tiles47 from '../assets/graphics/city/tile-047.bmp';
import tiles48 from '../assets/graphics/city/tile-048.bmp';
import tiles49 from '../assets/graphics/city/tile-049.bmp';
import tiles50 from '../assets/graphics/city/tile-050.bmp';
import tiles51 from '../assets/graphics/city/tile-051.bmp';
import tiles52 from '../assets/graphics/city/tile-052.bmp';
import tiles53 from '../assets/graphics/city/tile-053.bmp';
import tiles54 from '../assets/graphics/city/tile-054.bmp';
import tiles55 from '../assets/graphics/city/tile-055.bmp';
import tiles56 from '../assets/graphics/city/tile-056.bmp';
import tiles57 from '../assets/graphics/city/tile-057.bmp';
import tiles58 from '../assets/graphics/city/tile-058.bmp';
import tiles59 from '../assets/graphics/city/tile-059.bmp';
import tiles60 from '../assets/graphics/city/tile-060.bmp';
import tiles61 from '../assets/graphics/city/tile-061.bmp';
import tiles62 from '../assets/graphics/city/tile-062.bmp';
import tiles63 from '../assets/graphics/city/tile-063.bmp';
import tiles64 from '../assets/graphics/city/tile-064.bmp';
import tiles65 from '../assets/graphics/city/tile-065.bmp';
import tiles66 from '../assets/graphics/city/tile-066.bmp';
import tiles67 from '../assets/graphics/city/tile-067.bmp';
import tiles68 from '../assets/graphics/city/tile-068.bmp';
import tiles69 from '../assets/graphics/city/tile-069.bmp';
import tiles70 from '../assets/graphics/city/tile-070.bmp';
import tiles71 from '../assets/graphics/city/tile-071.bmp';
import tiles72 from '../assets/graphics/city/tile-072.bmp';
import tiles73 from '../assets/graphics/city/tile-073.bmp';
import tiles74 from '../assets/graphics/city/tile-074.bmp';
import tiles75 from '../assets/graphics/city/tile-075.bmp';
import tiles76 from '../assets/graphics/city/tile-076.bmp';
import tiles77 from '../assets/graphics/city/tile-077.bmp';
import tiles78 from '../assets/graphics/city/tile-078.bmp';
import tiles79 from '../assets/graphics/city/tile-079.bmp';
import tiles80 from '../assets/graphics/city/tile-080.bmp';
import tiles81 from '../assets/graphics/city/tile-081.bmp';
import tiles82 from '../assets/graphics/city/tile-082.bmp';
import tiles83 from '../assets/graphics/city/tile-083.bmp';
import tiles84 from '../assets/graphics/city/tile-084.bmp';
import tiles85 from '../assets/graphics/city/tile-085.bmp';
import tiles86 from '../assets/graphics/city/tile-086.bmp';
import tiles87 from '../assets/graphics/city/tile-087.bmp';
import tiles88 from '../assets/graphics/city/tile-088.bmp';
import tiles89 from '../assets/graphics/city/tile-089.bmp';
import tiles90 from '../assets/graphics/city/tile-090.bmp';
import tiles91 from '../assets/graphics/city/tile-091.bmp';
import tiles92 from '../assets/graphics/city/tile-092.bmp';
import tiles93 from '../assets/graphics/city/tile-093.bmp';
import tiles94 from '../assets/graphics/city/tile-094.bmp';
import tiles95 from '../assets/graphics/city/tile-095.bmp';
import tiles96 from '../assets/graphics/city/tile-096.bmp';
import tiles97 from '../assets/graphics/city/tile-097.bmp';
import tiles98 from '../assets/graphics/city/tile-098.bmp';
import tiles99 from '../assets/graphics/city/tile-099.bmp';
import tiles100 from '../assets/graphics/city/tile-100.bmp';
import tiles101 from '../assets/graphics/city/tile-101.bmp';
import tiles102 from '../assets/graphics/city/tile-102.bmp';
import tiles103 from '../assets/graphics/city/tile-103.bmp';
import tiles104 from '../assets/graphics/city/tile-104.bmp';
import tiles105 from '../assets/graphics/city/tile-105.bmp';
import tiles106 from '../assets/graphics/city/tile-106.bmp';
import tiles107 from '../assets/graphics/city/tile-107.bmp';
import tiles108 from '../assets/graphics/city/tile-108.bmp';
import tiles109 from '../assets/graphics/city/tile-109.bmp';
import tiles110 from '../assets/graphics/city/tile-110.bmp';
import tiles111 from '../assets/graphics/city/tile-111.bmp';
import tiles112 from '../assets/graphics/city/tile-112.bmp';
import tiles113 from '../assets/graphics/city/tile-113.bmp';
import tiles114 from '../assets/graphics/city/tile-114.bmp';
import tiles115 from '../assets/graphics/city/tile-115.bmp';
import tiles116 from '../assets/graphics/city/tile-116.bmp';
import tiles117 from '../assets/graphics/city/tile-117.bmp';
import tiles118 from '../assets/graphics/city/tile-118.bmp';
import tiles119 from '../assets/graphics/city/tile-119.bmp';
import tiles120 from '../assets/graphics/city/tile-120.bmp';
import tiles121 from '../assets/graphics/city/tile-121.bmp';
import tiles122 from '../assets/graphics/city/tile-122.bmp';
import tiles123 from '../assets/graphics/city/tile-123.bmp';
import tiles124 from '../assets/graphics/city/tile-124.bmp';
import tiles125 from '../assets/graphics/city/tile-125.bmp';
import tiles126 from '../assets/graphics/city/tile-126.bmp';
import tiles127 from '../assets/graphics/city/tile-127.bmp';
import tiles128 from '../assets/graphics/city/tile-128.bmp';
import tiles129 from '../assets/graphics/city/tile-129.bmp';
import tiles130 from '../assets/graphics/city/tile-130.bmp';
import tiles131 from '../assets/graphics/city/tile-131.bmp';
import tiles132 from '../assets/graphics/city/tile-132.bmp';
import tiles133 from '../assets/graphics/city/tile-133.bmp';
import tiles134 from '../assets/graphics/city/tile-134.bmp';
import tiles135 from '../assets/graphics/city/tile-135.bmp';
import tiles136 from '../assets/graphics/city/tile-136.bmp';
import tiles137 from '../assets/graphics/city/tile-137.bmp';
import tiles138 from '../assets/graphics/city/tile-138.bmp';
import tiles139 from '../assets/graphics/city/tile-139.bmp';
import tiles140 from '../assets/graphics/city/tile-140.bmp';
import tiles141 from '../assets/graphics/city/tile-141.bmp';
import tiles142 from '../assets/graphics/city/tile-142.bmp';
import tiles143 from '../assets/graphics/city/tile-143.bmp';
import tiles144 from '../assets/graphics/city/tile-144.bmp';
import tiles145 from '../assets/graphics/city/tile-145.bmp';
import tiles146 from '../assets/graphics/city/tile-146.bmp';
import tiles147 from '../assets/graphics/city/tile-147.bmp';
import tiles148 from '../assets/graphics/city/tile-148.bmp';
import tiles149 from '../assets/graphics/city/tile-149.bmp';
import tiles150 from '../assets/graphics/city/tile-150.bmp';
import tiles151 from '../assets/graphics/city/tile-151.bmp';
import tiles152 from '../assets/graphics/city/tile-152.bmp';
import tiles153 from '../assets/graphics/city/tile-153.bmp';
import tiles154 from '../assets/graphics/city/tile-154.bmp';
import tiles155 from '../assets/graphics/city/tile-155.bmp';
import tiles156 from '../assets/graphics/city/tile-156.bmp';
import tiles157 from '../assets/graphics/city/tile-157.bmp';
import tiles158 from '../assets/graphics/city/tile-158.bmp';
import tiles159 from '../assets/graphics/city/tile-159.bmp';
import tiles160 from '../assets/graphics/city/tile-160.bmp';
import tiles161 from '../assets/graphics/city/tile-161.bmp';
import tiles162 from '../assets/graphics/city/tile-162.bmp';
import tiles163 from '../assets/graphics/city/tile-163.bmp';
import tiles164 from '../assets/graphics/city/tile-164.bmp';
import tiles165 from '../assets/graphics/city/tile-165.bmp';
import tiles166 from '../assets/graphics/city/tile-166.bmp';
import tiles167 from '../assets/graphics/city/tile-167.bmp';
import tiles168 from '../assets/graphics/city/tile-168.bmp';
import tiles169 from '../assets/graphics/city/tile-169.bmp';
import tiles170 from '../assets/graphics/city/tile-170.bmp';
import tiles171 from '../assets/graphics/city/tile-171.bmp';
import tiles172 from '../assets/graphics/city/tile-172.bmp';
import tiles173 from '../assets/graphics/city/tile-173.bmp';
import tiles174 from '../assets/graphics/city/tile-174.bmp';
import tiles175 from '../assets/graphics/city/tile-175.bmp';
import tiles176 from '../assets/graphics/city/tile-176.bmp';
import tiles177 from '../assets/graphics/city/tile-177.bmp';
import tiles178 from '../assets/graphics/city/tile-178.bmp';
import tiles179 from '../assets/graphics/city/tile-179.bmp';
import tiles180 from '../assets/graphics/city/tile-180.bmp';
import tiles181 from '../assets/graphics/city/tile-181.bmp';
import tiles182 from '../assets/graphics/city/tile-182.bmp';
import tiles183 from '../assets/graphics/city/tile-183.bmp';
import tiles184 from '../assets/graphics/city/tile-184.bmp';
import tiles185 from '../assets/graphics/city/tile-185.bmp';
import tiles186 from '../assets/graphics/city/tile-186.bmp';
import tiles187 from '../assets/graphics/city/tile-187.bmp';
import tiles188 from '../assets/graphics/city/tile-188.bmp';
import tiles189 from '../assets/graphics/city/tile-189.bmp';
import tiles190 from '../assets/graphics/city/tile-190.bmp';
import tiles191 from '../assets/graphics/city/tile-191.bmp';
import tiles192 from '../assets/graphics/city/tile-192.bmp';
import tiles193 from '../assets/graphics/city/tile-193.bmp';
import tiles194 from '../assets/graphics/city/tile-194.bmp';
import tiles195 from '../assets/graphics/city/tile-195.bmp';
import tiles196 from '../assets/graphics/city/tile-196.bmp';
import tiles197 from '../assets/graphics/city/tile-197.bmp';
import tiles198 from '../assets/graphics/city/tile-198.bmp';
import tiles199 from '../assets/graphics/city/tile-199.bmp';
import tiles200 from '../assets/graphics/city/tile-200.bmp';
import tiles201 from '../assets/graphics/city/tile-201.bmp';
import tiles202 from '../assets/graphics/city/tile-202.bmp';
import tiles203 from '../assets/graphics/city/tile-203.bmp';
import tiles204 from '../assets/graphics/city/tile-204.bmp';
import tiles205 from '../assets/graphics/city/tile-205.bmp';
import tiles206 from '../assets/graphics/city/tile-206.bmp';
import tiles207 from '../assets/graphics/city/tile-207.bmp';
import tiles208 from '../assets/graphics/city/tile-208.bmp';
import tiles209 from '../assets/graphics/city/tile-209.bmp';
import tiles210 from '../assets/graphics/city/tile-210.bmp';
import tiles211 from '../assets/graphics/city/tile-211.bmp';
import tiles212 from '../assets/graphics/city/tile-212.bmp';
import tiles213 from '../assets/graphics/city/tile-213.bmp';
import tiles214 from '../assets/graphics/city/tile-214.bmp';
import tiles215 from '../assets/graphics/city/tile-215.bmp';
import tiles216 from '../assets/graphics/city/tile-216.bmp';
import tiles217 from '../assets/graphics/city/tile-217.bmp';
import tiles218 from '../assets/graphics/city/tile-218.bmp';
import tiles219 from '../assets/graphics/city/tile-219.bmp';
import tiles220 from '../assets/graphics/city/tile-220.bmp';
import tiles221 from '../assets/graphics/city/tile-221.bmp';
import tiles222 from '../assets/graphics/city/tile-222.bmp';
import tiles223 from '../assets/graphics/city/tile-223.bmp';
import tiles224 from '../assets/graphics/city/tile-224.bmp';
import tiles225 from '../assets/graphics/city/tile-225.bmp';
import tiles226 from '../assets/graphics/city/tile-226.bmp';
import tiles227 from '../assets/graphics/city/tile-227.bmp';
import tiles228 from '../assets/graphics/city/tile-228.bmp';
import tiles229 from '../assets/graphics/city/tile-229.bmp';
import tiles230 from '../assets/graphics/city/tile-230.bmp';
import tiles231 from '../assets/graphics/city/tile-231.bmp';
import tiles232 from '../assets/graphics/city/tile-232.bmp';
import tiles233 from '../assets/graphics/city/tile-233.bmp';
import tiles234 from '../assets/graphics/city/tile-234.bmp';
import tiles235 from '../assets/graphics/city/tile-235.bmp';
import tiles236 from '../assets/graphics/city/tile-236.bmp';
import tiles237 from '../assets/graphics/city/tile-237.bmp';
import tiles238 from '../assets/graphics/city/tile-238.bmp';
import tiles239 from '../assets/graphics/city/tile-239.bmp';
import tiles240 from '../assets/graphics/city/tile-240.bmp';
import tiles241 from '../assets/graphics/city/tile-241.bmp';
import tiles242 from '../assets/graphics/city/tile-242.bmp';
import tiles243 from '../assets/graphics/city/tile-243.bmp';
import tiles244 from '../assets/graphics/city/tile-244.bmp';
import tiles245 from '../assets/graphics/city/tile-245.bmp';
import tiles246 from '../assets/graphics/city/tile-246.bmp';
import tiles247 from '../assets/graphics/city/tile-247.bmp';
import tiles248 from '../assets/graphics/city/tile-248.bmp';
import tiles249 from '../assets/graphics/city/tile-249.bmp';
import tiles250 from '../assets/graphics/city/tile-250.bmp';
import tiles251 from '../assets/graphics/city/tile-251.bmp';
import tiles252 from '../assets/graphics/city/tile-252.bmp';
import tiles253 from '../assets/graphics/city/tile-253.bmp';
import tiles254 from '../assets/graphics/city/tile-254.bmp';
import tiles255 from '../assets/graphics/city/tile-255.bmp';
import tiles256 from '../assets/graphics/glyphs/blank.bmp';
import tiles257 from '../assets/graphics/glyphs/digit-0.bmp';
import tiles258 from '../assets/graphics/glyphs/digit-1.bmp';
import tiles259 from '../assets/graphics/glyphs/digit-2.bmp';
import tiles260 from '../assets/graphics/glyphs/digit-3.bmp';
import tiles261 from '../assets/graphics/glyphs/digit-4.bmp';
import tiles262 from '../assets/graphics/glyphs/digit-5.bmp';
import tiles263 from '../assets/graphics/glyphs/digit-6.bmp';
import tiles264 from '../assets/graphics/glyphs/digit-7.bmp';
import tiles265 from '../assets/graphics/glyphs/digit-8.bmp';
import tiles266 from '../assets/graphics/glyphs/digit-9.bmp';
import tiles267 from '../assets/graphics/interface/stamina-body.bmp';
import tiles268 from '../assets/graphics/interface/stamina-end.bmp';
import tiles269 from '../assets/graphics/interface/life-mark.bmp';
import tiles270 from '../assets/graphics/interface/life-end.bmp';
import tiles271 from '../assets/graphics/interface/mark-015.bmp';
import tiles272 from '../assets/graphics/interface/mark-016.bmp';
import tiles273 from '../assets/graphics/interface/mark-017.bmp';
import tiles274 from '../assets/graphics/glyphs/upper-a.bmp';
import tiles275 from '../assets/graphics/glyphs/upper-b.bmp';
import tiles276 from '../assets/graphics/glyphs/upper-c.bmp';
import tiles277 from '../assets/graphics/glyphs/upper-d.bmp';
import tiles278 from '../assets/graphics/glyphs/upper-e.bmp';
import tiles279 from '../assets/graphics/glyphs/upper-f.bmp';
import tiles280 from '../assets/graphics/glyphs/upper-g.bmp';
import tiles281 from '../assets/graphics/glyphs/upper-h.bmp';
import tiles282 from '../assets/graphics/glyphs/upper-i.bmp';
import tiles283 from '../assets/graphics/glyphs/upper-j.bmp';
import tiles284 from '../assets/graphics/glyphs/upper-k.bmp';
import tiles285 from '../assets/graphics/glyphs/upper-l.bmp';
import tiles286 from '../assets/graphics/glyphs/upper-m.bmp';
import tiles287 from '../assets/graphics/glyphs/upper-n.bmp';
import tiles288 from '../assets/graphics/glyphs/upper-o.bmp';
import tiles289 from '../assets/graphics/glyphs/upper-p.bmp';
import tiles290 from '../assets/graphics/glyphs/upper-q.bmp';
import tiles291 from '../assets/graphics/glyphs/upper-r.bmp';
import tiles292 from '../assets/graphics/glyphs/upper-s.bmp';
import tiles293 from '../assets/graphics/glyphs/upper-t.bmp';
import tiles294 from '../assets/graphics/glyphs/upper-u.bmp';
import tiles295 from '../assets/graphics/glyphs/upper-v.bmp';
import tiles296 from '../assets/graphics/glyphs/upper-w.bmp';
import tiles297 from '../assets/graphics/glyphs/upper-x.bmp';
import tiles298 from '../assets/graphics/glyphs/upper-y.bmp';
import tiles299 from '../assets/graphics/glyphs/upper-z.bmp';
import tiles300 from '../assets/graphics/interface/mark-044.bmp';
import tiles301 from '../assets/graphics/interface/mark-045.bmp';
import tiles302 from '../assets/graphics/interface/mark-046.bmp';
import tiles303 from '../assets/graphics/interface/mark-047.bmp';
import tiles304 from '../assets/graphics/interface/mark-048.bmp';
import tiles305 from '../assets/graphics/interface/mark-049.bmp';
import tiles306 from '../assets/graphics/interface/mark-050.bmp';
import tiles307 from '../assets/graphics/interface/mark-051.bmp';
import tiles308 from '../assets/graphics/interface/mark-052.bmp';
import tiles309 from '../assets/graphics/interface/mark-053.bmp';
import tiles310 from '../assets/graphics/interface/mark-054.bmp';
import tiles311 from '../assets/graphics/interface/mark-055.bmp';
import tiles312 from '../assets/graphics/interface/mark-056.bmp';
import tiles313 from '../assets/graphics/interface/mark-057.bmp';
import tiles314 from '../assets/graphics/interface/mark-058.bmp';
import tiles315 from '../assets/graphics/interface/mark-059.bmp';
import tiles316 from '../assets/graphics/interface/mark-060.bmp';
import tiles317 from '../assets/graphics/interface/mark-061.bmp';
import tiles318 from '../assets/graphics/interface/mark-062.bmp';
import tiles319 from '../assets/graphics/interface/mark-063.bmp';
import tiles320 from '../assets/graphics/interface/mark-064.bmp';
import tiles321 from '../assets/graphics/interface/mark-065.bmp';
import tiles322 from '../assets/graphics/interface/mark-066.bmp';
import tiles323 from '../assets/graphics/interface/mark-067.bmp';
import tiles324 from '../assets/graphics/interface/mark-068.bmp';
import tiles325 from '../assets/graphics/interface/mark-069.bmp';
import tiles326 from '../assets/graphics/interface/mark-070.bmp';
import tiles327 from '../assets/graphics/interface/mark-071.bmp';
import tiles328 from '../assets/graphics/interface/mark-072.bmp';
import tiles329 from '../assets/graphics/interface/mark-073.bmp';
import tiles330 from '../assets/graphics/interface/mark-074.bmp';
import tiles331 from '../assets/graphics/interface/mark-075.bmp';
import splash0 from '../assets/graphics/splash.bmp';
import titleCga from '../assets/graphics/intro-cga.bmp';
import titleEga from '../assets/graphics/intro-ega.bmp';
import { CGA_RGB, ORIGINAL_EGA_PALETTE } from './game/rendering/video-format.js';
import type { GraphicsProfile } from './game/rendering/video-buffers.js';

export const BUNDLED_ARTWORK = {
  tiles: [
    tiles0,
    tiles1,
    tiles2,
    tiles3,
    tiles4,
    tiles5,
    tiles6,
    tiles7,
    tiles8,
    tiles9,
    tiles10,
    tiles11,
    tiles12,
    tiles13,
    tiles14,
    tiles15,
    tiles16,
    tiles17,
    tiles18,
    tiles19,
    tiles20,
    tiles21,
    tiles22,
    tiles23,
    tiles24,
    tiles25,
    tiles26,
    tiles27,
    tiles28,
    tiles29,
    tiles30,
    tiles31,
    tiles32,
    tiles33,
    tiles34,
    tiles35,
    tiles36,
    tiles37,
    tiles38,
    tiles39,
    tiles40,
    tiles41,
    tiles42,
    tiles43,
    tiles44,
    tiles45,
    tiles46,
    tiles47,
    tiles48,
    tiles49,
    tiles50,
    tiles51,
    tiles52,
    tiles53,
    tiles54,
    tiles55,
    tiles56,
    tiles57,
    tiles58,
    tiles59,
    tiles60,
    tiles61,
    tiles62,
    tiles63,
    tiles64,
    tiles65,
    tiles66,
    tiles67,
    tiles68,
    tiles69,
    tiles70,
    tiles71,
    tiles72,
    tiles73,
    tiles74,
    tiles75,
    tiles76,
    tiles77,
    tiles78,
    tiles79,
    tiles80,
    tiles81,
    tiles82,
    tiles83,
    tiles84,
    tiles85,
    tiles86,
    tiles87,
    tiles88,
    tiles89,
    tiles90,
    tiles91,
    tiles92,
    tiles93,
    tiles94,
    tiles95,
    tiles96,
    tiles97,
    tiles98,
    tiles99,
    tiles100,
    tiles101,
    tiles102,
    tiles103,
    tiles104,
    tiles105,
    tiles106,
    tiles107,
    tiles108,
    tiles109,
    tiles110,
    tiles111,
    tiles112,
    tiles113,
    tiles114,
    tiles115,
    tiles116,
    tiles117,
    tiles118,
    tiles119,
    tiles120,
    tiles121,
    tiles122,
    tiles123,
    tiles124,
    tiles125,
    tiles126,
    tiles127,
    tiles128,
    tiles129,
    tiles130,
    tiles131,
    tiles132,
    tiles133,
    tiles134,
    tiles135,
    tiles136,
    tiles137,
    tiles138,
    tiles139,
    tiles140,
    tiles141,
    tiles142,
    tiles143,
    tiles144,
    tiles145,
    tiles146,
    tiles147,
    tiles148,
    tiles149,
    tiles150,
    tiles151,
    tiles152,
    tiles153,
    tiles154,
    tiles155,
    tiles156,
    tiles157,
    tiles158,
    tiles159,
    tiles160,
    tiles161,
    tiles162,
    tiles163,
    tiles164,
    tiles165,
    tiles166,
    tiles167,
    tiles168,
    tiles169,
    tiles170,
    tiles171,
    tiles172,
    tiles173,
    tiles174,
    tiles175,
    tiles176,
    tiles177,
    tiles178,
    tiles179,
    tiles180,
    tiles181,
    tiles182,
    tiles183,
    tiles184,
    tiles185,
    tiles186,
    tiles187,
    tiles188,
    tiles189,
    tiles190,
    tiles191,
    tiles192,
    tiles193,
    tiles194,
    tiles195,
    tiles196,
    tiles197,
    tiles198,
    tiles199,
    tiles200,
    tiles201,
    tiles202,
    tiles203,
    tiles204,
    tiles205,
    tiles206,
    tiles207,
    tiles208,
    tiles209,
    tiles210,
    tiles211,
    tiles212,
    tiles213,
    tiles214,
    tiles215,
    tiles216,
    tiles217,
    tiles218,
    tiles219,
    tiles220,
    tiles221,
    tiles222,
    tiles223,
    tiles224,
    tiles225,
    tiles226,
    tiles227,
    tiles228,
    tiles229,
    tiles230,
    tiles231,
    tiles232,
    tiles233,
    tiles234,
    tiles235,
    tiles236,
    tiles237,
    tiles238,
    tiles239,
    tiles240,
    tiles241,
    tiles242,
    tiles243,
    tiles244,
    tiles245,
    tiles246,
    tiles247,
    tiles248,
    tiles249,
    tiles250,
    tiles251,
    tiles252,
    tiles253,
    tiles254,
    tiles255,
    tiles256,
    tiles257,
    tiles258,
    tiles259,
    tiles260,
    tiles261,
    tiles262,
    tiles263,
    tiles264,
    tiles265,
    tiles266,
    tiles267,
    tiles268,
    tiles269,
    tiles270,
    tiles271,
    tiles272,
    tiles273,
    tiles274,
    tiles275,
    tiles276,
    tiles277,
    tiles278,
    tiles279,
    tiles280,
    tiles281,
    tiles282,
    tiles283,
    tiles284,
    tiles285,
    tiles286,
    tiles287,
    tiles288,
    tiles289,
    tiles290,
    tiles291,
    tiles292,
    tiles293,
    tiles294,
    tiles295,
    tiles296,
    tiles297,
    tiles298,
    tiles299,
    tiles300,
    tiles301,
    tiles302,
    tiles303,
    tiles304,
    tiles305,
    tiles306,
    tiles307,
    tiles308,
    tiles309,
    tiles310,
    tiles311,
    tiles312,
    tiles313,
    tiles314,
    tiles315,
    tiles316,
    tiles317,
    tiles318,
    tiles319,
    tiles320,
    tiles321,
    tiles322,
    tiles323,
    tiles324,
    tiles325,
    tiles326,
    tiles327,
    tiles328,
    tiles329,
    tiles330,
    tiles331,
  ],
  sprites: spriteArtwork,
  splash: splash0,
  title: { cga: titleCga, ega: titleEga },
} satisfies EmbeddedArtwork;

export interface IndexedBitmap {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
  readonly palette: readonly number[];
}

const FILE_HEADER_BYTES = 14;
const INFO_HEADER_BYTES = 40;
const PALETTE_ENTRY_BYTES = 4;
const BITS_PER_PIXEL = 8;

/** Read our uncompressed indexed BMP assets without color conversion losing palette indices. */
export function decodeIndexedBitmap(bytes: Uint8Array): IndexedBitmap {
  if (bytes.length < FILE_HEADER_BYTES + INFO_HEADER_BYTES) {
    throw new Error('Truncated bitmap header');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const pixelOffset = view.getUint32(10, true);
  const headerSize = view.getUint32(14, true);
  const width = view.getInt32(18, true);
  const signedHeight = view.getInt32(22, true);
  const height = Math.abs(signedHeight);
  const colorCount = view.getUint32(46, true);
  const stride = Math.ceil(width / PALETTE_ENTRY_BYTES) * PALETTE_ENTRY_BYTES;
  const paletteEnd = FILE_HEADER_BYTES + headerSize + colorCount * PALETTE_ENTRY_BYTES;

  if (
    view.getUint16(0, true) !== 0x4d42 ||
    view.getUint32(2, true) !== bytes.length ||
    headerSize !== INFO_HEADER_BYTES ||
    view.getUint16(26, true) !== 1 ||
    view.getUint16(28, true) !== BITS_PER_PIXEL ||
    view.getUint32(30, true) !== 0 ||
    width <= 0 ||
    height === 0 ||
    colorCount === 0 ||
    colorCount > 256 ||
    pixelOffset < paletteEnd ||
    pixelOffset > bytes.length ||
    stride * height > bytes.length - pixelOffset
  ) {
    throw new Error('Unsupported or damaged indexed bitmap');
  }

  const palette = Array.from(
    { length: colorCount },
    (_, index) =>
      view.getUint32(FILE_HEADER_BYTES + headerSize + index * PALETTE_ENTRY_BYTES, true) & 0xffffff,
  );
  const pixels = new Uint8Array(width * height);

  for (let y = 0; y < height; y++) {
    const sourceY = signedHeight < 0 ? y : height - y - 1;
    const row = bytes.subarray(
      pixelOffset + sourceY * stride,
      pixelOffset + sourceY * stride + width,
    );

    if (row.some((index) => index >= colorCount)) {
      throw new Error('Bitmap pixel refers to a missing palette color');
    }

    pixels.set(row, y * width);
  }

  return { width, height, pixels, palette };
}

/** Bundler imports are data URLs, so startup needs no separate image fetch. */
export function decodeBitmapDataUrl(url: string): Uint8Array<ArrayBuffer> {
  const match = /^data:image\/(?:bmp|x-ms-bmp);base64,([A-Za-z0-9+/=]+)$/.exec(url);

  if (!match) {
    throw new Error('Expected an embedded BMP asset');
  }

  return Uint8Array.from(atob(requiredAt(match, 1)), (character) => character.charCodeAt(0));
}

/** Sprites, city tiles and glyphs are independent images. Opening screens retain a raster adapter. */
export interface GameArtwork {
  tiles: readonly IndexedBitmap[];
  splash: Uint8Array;
  title: Readonly<Record<GraphicsProfile, IndexedBitmap>>;
  sprites: readonly IndexedBitmap[];
}

export interface EmbeddedArtwork {
  readonly tiles: readonly string[];
  readonly sprites: readonly string[];
  readonly splash: string;
  readonly title: Readonly<Record<GraphicsProfile, string>>;
}
export interface ArtworkBitmaps {
  readonly tiles: readonly Uint8Array[];
  readonly sprites: readonly Uint8Array[];
  readonly splash: Uint8Array;
  readonly title: Readonly<Record<GraphicsProfile, Uint8Array>>;
}
const CITY_PATTERN_COUNT = 256;
const TILE_SIZE = 8;
const PIXELS_PER_PAIR = 2;

function pixel(bitmap: IndexedBitmap, x: number, y: number): number {
  return requiredAt(bitmap.pixels, y * bitmap.width + x);
}

function splashPixels(bitmap: IndexedBitmap): Uint8Array {
  const result = new Uint8Array(16384);

  for (let y = 0; y < bitmap.height; y++) {
    for (let x = 0; x < bitmap.width; x++) {
      const color = pixel(bitmap, x, y);

      if (color > 1) {
        throw new Error('Splash artwork must be monochrome');
      }

      const offset = Math.floor(y / 2) * 80 + (y % 2) * 8192 + Math.floor(x / 8);

      result[offset] = requiredAt(result, offset) | (color << (7 - (x % 8)));
    }
  }

  return result;
}

function titlePicture(source: Uint8Array, profile: GraphicsProfile): IndexedBitmap {
  const picture = decodeIndexedBitmap(source);

  if (picture.width !== 320 || picture.height !== 200) {
    throw new Error('The title picture must be 320 × 200');
  }

  const palette =
    profile === 'cga'
      ? [0, 3, 5, 7].map((index) => requiredAt(CGA_RGB, index))
      : ORIGINAL_EGA_PALETTE.map((entry) => requiredAt(CGA_RGB, (entry & 7) | ((entry >>> 1) & 8)));
  const inks = picture.palette.map((rgb, index) => {
    if (palette[index] === rgb) {
      return index;
    }

    const ink = palette.findIndex((color) => color === rgb);

    if (ink < 0) {
      throw new Error(`The title picture contains a color outside the ${profile} palette`);
    }

    return ink;
  });

  return { ...picture, palette, pixels: picture.pixels.map((pixel) => requiredAt(inks, pixel)) };
}

/** Every sprite/glyph/tile retains its own bitmap; no atlas or compressed sprite bank is rebuilt. */
export function decodeGameArtwork(assets: ArtworkBitmaps): GameArtwork {
  if (
    assets.tiles.length !== ARTWORK_COUNTS.tiles ||
    assets.sprites.length !== ARTWORK_COUNTS.sprites
  ) {
    throw new Error('Artwork is missing an image');
  }

  const tiles = assets.tiles.map((bytes, index) => {
    const bitmap = decodeIndexedBitmap(bytes);

    if (
      bitmap.width !== TILE_SIZE ||
      bitmap.height !== TILE_SIZE ||
      bitmap.palette.length !== (index < CITY_PATTERN_COUNT ? 4 : 2)
    ) {
      throw new Error('Tile or glyph dimensions/palette differ');
    }

    if (index < CITY_PATTERN_COUNT) {
      for (let pixel = 0; pixel < bitmap.pixels.length; pixel += PIXELS_PER_PAIR) {
        if (bitmap.pixels[pixel] !== bitmap.pixels[pixel + 1]) {
          throw new Error('City pattern pixels must form horizontal pairs');
        }
      }
    }

    return bitmap;
  });
  const sprites = assets.sprites.map((bytes) => {
    const bitmap = decodeIndexedBitmap(bytes);

    if (bitmap.palette.length !== 16) {
      throw new Error('Sprite palette differs');
    }

    return bitmap;
  });
  const splash = decodeIndexedBitmap(assets.splash);

  if (splash.width !== 640 || splash.height !== 200) {
    throw new Error('The publisher splash must be 640 × 200');
  }

  return {
    tiles,
    sprites,
    splash: splashPixels(splash),
    title: {
      cga: titlePicture(assets.title.cga, 'cga'),
      ega: titlePicture(assets.title.ega, 'ega'),
    },
  };
}

export function decodeEmbeddedArtwork(sources: EmbeddedArtwork): GameArtwork {
  return decodeGameArtwork({
    tiles: sources.tiles.map(decodeBitmapDataUrl),
    splash: decodeBitmapDataUrl(sources.splash),
    title: {
      cga: decodeBitmapDataUrl(sources.title.cga),
      ega: decodeBitmapDataUrl(sources.title.ega),
    },
    sprites: sources.sprites.map(decodeBitmapDataUrl),
  });
}
