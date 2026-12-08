# مصادر الخامات والنماذج

كلها برخصة **CC0** (ملكية عامة، بلا شرط نسب) من [Poly Haven](https://polyhaven.com). تُنزَّل بـ `node tools/blender/fetch_assets.mjs` إلى `tools/blender/cache/` (غير محفوظ في git)، ويُتحقق من كل ملف بـ md5.

## الخامات (PBR)
| المعرّف | الاستخدام |
|---|---|
| [marble_01](https://polyhaven.com/a/marble_01) | حجر الواجهة الفاتح وجدران الداخل والقاعدة الداكنة |
| [terrazzo_tiles](https://polyhaven.com/a/terrazzo_tiles) | أرضية التيرازو |
| [walnut_veneer](https://polyhaven.com/a/walnut_veneer) | خشب الجدران والمكتب ومِزلاج |
| [large_floor_tiles_02](https://polyhaven.com/a/large_floor_tiles_02) | بلاط الساحة والرصيف |
| [asphalt_02](https://polyhaven.com/a/asphalt_02) | الشارع والمواقف |
| [gravelly_sand](https://polyhaven.com/a/gravelly_sand) | أرض الموقع وأحواض التشجير |
| [white_plaster_02](https://polyhaven.com/a/white_plaster_02) | الأسقف |
| [metal_plate](https://polyhaven.com/a/metal_plate) | (احتياط للفولاذ) |

## السماء
| [kloppenheim_02_puresky](https://polyhaven.com/a/kloppenheim_02_puresky) | سماء الليل (HDRI) ملوّنة بالأزرق العميق |
|---|---|

## النماذج
| المعرّف | الاستخدام |
|---|---|
| [tree_small_02](https://polyhaven.com/a/tree_small_02) | أشجار التشجير الغربي |
| [shrub_02](https://polyhaven.com/a/shrub_02) | الشجيرات المنخفضة |
| [security_camera_02](https://polyhaven.com/a/security_camera_02) | كاميرات السور والمبنى |
| [potted_plant_02](https://polyhaven.com/a/potted_plant_02) | نباتات الردهة |
| [modern_arm_chair_01](https://polyhaven.com/a/modern_arm_chair_01) | مقاعد غرفة الانتظار |
| [modern_coffee_table_01](https://polyhaven.com/a/modern_coffee_table_01) | طاولة غرفة الانتظار |

## ما صُنع هنا
- المبنى والموقع والأثاث الثابت وأم ورق ومِزلاج: نمذجة إجرائية في `tools/blender/` من `reference/rasin/building.json` و`security.json`.
- الشيلة والشماغ وشبك السور: خامات إجرائية في Blender.
- الشاشات واللافتات وشاشة قفل الجوال (البجعة والأيقونات): رسم أصلي بـ HTML/SVG في `tools/blender/make_textures.ts`.
- خط اسم «رَصين» على الواجهة: Tahoma Bold من خطوط Windows، يُحوَّل إلى مجسم داخل Blender فقط ولا يُوزَّع ملف الخط.
