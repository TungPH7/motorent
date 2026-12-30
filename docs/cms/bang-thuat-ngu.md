# Bảng thuật ngữ và từ khóa SEO của agent viết bài

> **Bản nháp, chờ người bản ngữ duyệt.** Claude viết bảng này ngày 24/12/2026. Mỗi thứ tiếng cần một người bản ngữ đọc lại cột của mình và các từ khóa SEO.
>
> - Agent `cms-writer` (`.claude/agents/cms-writer.md`) đọc file này trước khi viết. Gặp một thuật ngữ có trong bảng, agent dùng đúng bản dịch của bảng.
> - Agent không thêm hay sửa gì trong file này. Thiếu từ nào, agent ghi vào báo cáo cuối; chủ tiệm hoặc người bản ngữ thêm vào đây.
> - Sự thật về bằng lái, luật, giá và giấy tờ: agent chỉ nói những gì có ở mục "Điều được nói", và không bao giờ nói những gì ở mục "Điều không được nói".
> - Chủ tiệm chốt thêm điều gì thì chép vào mục "Điều được nói", kèm nguồn.

## Bảng thuật ngữ

Chữ Trung viết bằng chữ giản thể. Ở những chỗ trang web (A1) đã có chữ, bảng dùng đúng chữ của A1 (`apps/web/messages/*.json`): loại xe (`bikes.types`), tiền cọc (`bikes.deposit`), giao xe (`prices.deliveryHeading`), trả trễ (`prices.lateHeading`), gói thuê (`prices.late`), hợp đồng (`pages.terms.signedNote`), giờ mở cửa (`footer.hours`), nhắn tin với tiệm (`chat.articleLabel`).

| vi                                            | en                                                  | ko                               | zh                                | ja                                | fr                                                         |
| --------------------------------------------- | --------------------------------------------------- | -------------------------------- | --------------------------------- | --------------------------------- | ---------------------------------------------------------- |
| thuê xe máy                                   | motorbike rental                                    | 오토바이 렌트                    | 摩托车租赁                        | バイクレンタル                    | location de scooters                                       |
| xe máy                                        | motorbike                                           | 오토바이                         | 摩托车                            | バイク                            | moto                                                       |
| xe tay ga                                     | scooter                                             | 스쿠터                           | 踏板摩托车                        | スクーター                        | scooter                                                    |
| xe số                                         | manual motorbike                                    | 수동 오토바이                    | 手动挡摩托车                      | マニュアルバイク                  | moto à vitesses manuelles                                  |
| xe điện                                       | electric scooter                                    | 전기 스쿠터                      | 电动踏板车                        | 電動スクーター                    | scooter électrique                                         |
| tiệm                                          | the shop                                            | 매장                             | 店铺                              | お店                              | boutique                                                   |
| gói thuê                                      | plan                                                | 요금제                           | 套餐                              | プラン                            | formule                                                    |
| nhận xe                                       | pick-up                                             | 오토바이 인수                    | 取车                              | 受け取り                          | retrait de la moto                                         |
| trả xe                                        | return                                              | 반납                             | 还车                              | 返却                              | retour                                                     |
| giao xe                                       | delivery                                            | 배달                             | 送车                              | 配達                              | livraison                                                  |
| tới lấy xe                                    | collection from your hotel                          | 호텔에서 오토바이 회수           | 上门取车                          | ホテルでのバイク引き取り          | récupération de la moto à l'hôtel                          |
| tiền cọc                                      | deposit                                             | 보증금                           | 押金                              | デポジット                        | caution                                                    |
| hộ chiếu                                      | passport                                            | 여권                             | 护照                              | パスポート                        | passeport                                                  |
| không giữ hộ chiếu                            | we don't keep your passport                         | 여권을 맡기지 않습니다           | 不押护照                          | パスポートはお預かりしません      | nous ne gardons pas votre passeport                        |
| hợp đồng thuê xe                              | rental agreement                                    | 렌트 계약서                      | 租车合同                          | レンタル契約書                    | contrat de location                                        |
| trả trễ                                       | late return                                         | 늦은 반납                        | 逾期还车                          | 返却の遅れ                        | retour en retard                                           |
| gia hạn                                       | rental extension                                    | 렌트 연장                        | 续租                              | レンタル延長                      | prolongation de la location                                |
| giờ mở cửa                                    | opening hours                                       | 영업시간                         | 营业时间                          | 営業時間                          | horaires d'ouverture                                       |
| nhắn tin với tiệm                             | chat with the shop                                  | 매장과 채팅하기                  | 与店铺聊天                        | お店とチャット                    | discuter avec la boutique                                  |
| bằng lái A1                                   | A1 motorcycle licence                               | A1 오토바이 면허                 | A1类摩托车驾照                    | A1バイク免許                      | permis moto A1                                             |
| giấy phép lái xe quốc tế (IDP, Công ước 1968) | International Driving Permit (IDP, 1968 Convention) | 국제운전면허증(IDP, 1968년 협약) | 国际驾驶许可证（IDP，1968年公约） | 国際運転免許証（IDP、1968年条約） | permis de conduire international (PCI, convention de 1968) |
| mũ bảo hiểm                                   | helmet                                              | 헬멧                             | 头盔                              | ヘルメット                        | casque                                                     |
| áo mưa                                        | raincoat                                            | 우비                             | 雨衣                              | レインコート                      | poncho de pluie                                            |
| đổ xăng                                       | refuel                                              | 주유                             | 加油                              | 給油                              | faire le plein                                             |
| cây xăng                                      | petrol station                                      | 주유소                           | 加油站                            | ガソリンスタンド                  | station-service                                            |
| sạc pin                                       | charge the battery                                  | 배터리 충전                      | 充电                              | 充電                              | recharger la batterie                                      |
| phạt nguội                                    | camera traffic fine                                 | 무인 단속 과태료                 | 电子眼罚单                        | カメラ取り締まりによる罰金        | amende par caméra routière                                 |
| luật giao thông                               | traffic rules                                       | 교통 법규                        | 交通规则                          | 交通ルール                        | code de la route                                           |
| mùa mưa                                       | rainy season                                        | 우기                             | 雨季                              | 雨季                              | saison des pluies                                          |
| Đà Nẵng                                       | Da Nang                                             | 다낭                             | 岘港                              | ダナン                            | Da Nang                                                    |
| đèo Hải Vân                                   | Hai Van Pass                                        | 하이반 패스                      | 海云岭                            | ハイヴァン峠                      | col des Nuages                                             |
| bán đảo Sơn Trà                               | Son Tra Peninsula                                   | 선짜 반도                        | 山茶半岛                          | ソンチャ半島                      | péninsule de Son Tra                                       |
| Hội An                                        | Hoi An                                              | 호이안                           | 会安                              | ホイアン                          | Hoi An                                                     |
| Ngũ Hành Sơn                                  | Marble Mountains                                    | 오행산                           | 五行山                            | 五行山                            | montagnes de Marbre                                        |
| biển Mỹ Khê                                   | My Khe Beach                                        | 미케 비치                        | 美溪海滩                          | ミーケービーチ                    | plage de My Khe                                            |
| chợ Hàn                                       | Han Market                                          | 한시장                           | 韩市场                            | ハン市場                          | marché Han                                                 |
| cầu Rồng                                      | Dragon Bridge                                       | 용다리                           | 龙桥                              | ドラゴンブリッジ                  | pont du Dragon                                             |
| Bà Nà Hills                                   | Ba Na Hills                                         | 바나힐                           | 巴拿山                            | バーナーヒルズ                    | Ba Na Hills                                                |

### Ghi chú khi dùng bảng

- **Giọng văn theo A1:** `ko` viết thể 합니다; `ja` viết thể です・ます; `zh` xưng 您; `fr` xưng "vous"; `vi` xưng "bạn".
- **`fr`:** "moto" là xe máy nói chung (như menu "Motos" của A1), "scooter" là xe tay ga; cụm "thuê xe máy" là "location de scooters" như tiêu đề trang chủ A1. Lần đầu nhắc đèo Hải Vân có thể viết "col des Nuages (col de Hai Van)", vì khách Pháp biết cả hai tên.
- **`en`:** "pick-up" là lúc khách nhận xe; khi tiệm tới lấy xe thì viết "collection from your hotel", để hai việc không lẫn vào nhau.
- **Địa danh ở `ko`, `zh`, `ja`:** lần đầu nhắc có thể thêm tên Latin trong ngoặc, ví dụ "ハイヴァン峠（Hai Van Pass）", để khách tìm được trên bản đồ.
- **Thuật ngữ không phải là lời khẳng định.** Các dòng "không giữ hộ chiếu", "bằng lái A1", "IDP" chỉ cho biết dịch thế nào. Được nói gì về chúng thì xem các mục bên dưới.

## Từ khóa SEO

Từ khóa chính (hoặc một biến thể tự nhiên, ví dụ thêm giới từ hay đổi trật tự cho đúng ngữ pháp) đi vào tiêu đề, đoạn đầu và mô tả cho Google. Từ khóa phụ dùng ở tiêu đề mục hay trong bài khi hợp ý. Không nhồi từ khóa. Từ khóa chính khớp với tiêu đề trang chủ A1 (`home.title`) của từng thứ tiếng.

| Thứ tiếng | Từ khóa chính            | Từ khóa phụ                                                                                                          |
| --------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| vi        | thuê xe máy Đà Nẵng      | thuê xe tay ga Đà Nẵng; thuê xe điện Đà Nẵng; thuê xe máy giao tận khách sạn; thuê xe máy đi Hội An                  |
| en        | motorbike rental Da Nang | scooter rental Da Nang; rent a motorbike in Da Nang; electric scooter rental Da Nang; Da Nang to Hoi An by motorbike |
| ko        | 다낭 오토바이 렌트       | 다낭 오토바이 대여; 다낭 스쿠터 렌트; 다낭 전기 스쿠터 렌트; 다낭 오토바이 호텔 배달                                 |
| zh        | 岘港摩托车租赁           | 岘港租摩托车; 岘港租踏板车; 岘港租电动车; 岘港租车送到酒店                                                           |
| ja        | ダナン バイクレンタル    | ダナン レンタルバイク; ダナン スクーター レンタル; ダナン 電動スクーター; ダナンからホイアン バイク                  |
| fr        | location scooter Da Nang | location moto Da Nang; louer un scooter à Da Nang; scooter électrique Da Nang; Da Nang Hoi An en scooter             |

## Điều được nói

Agent nói những điều này bằng lời của mình ở từng thứ tiếng, giữ đúng ý, không thêm chi tiết. Số liệu luôn là khóa `{{…}}` (lấy bằng lệnh `values`), không bao giờ là con số gõ tay.

### A. Đã có trên trang web (A1)

Nguồn: `apps/web/messages/vi.json` và `en.json` (bốn file còn lại cùng khóa).

| Chủ đề                | Được nói                                                                                                                                                                                                                                                                                                              | Nguồn (khóa)                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Xe                    | Tiệm cho thuê xe tay ga và xe điện, giao tận khách sạn. Các loại xe A1 gọi tên là xe điện, xe tay ga, xe số. Xe cụ thể chỉ gọi bằng tên dòng xe mà lệnh `values` in ra.                                                                                                                                               | `home.lead`, `bikes.types`                                            |
| Giá thuê              | Giá thuê từng xe theo giờ, ngày, tuần hoặc tháng, kèm tiền cọc. Giá viết bằng `{{MODEL_HOUR:…}}`, `{{MODEL_DAY:…}}`, `{{MODEL_WEEK:…}}`, `{{MODEL_MONTH:…}}`. Chỉ nói gói nào có khóa của xe đó trong `values`.                                                                                                       | `prices.lead`                                                         |
| Tiền cọc              | Tiền cọc tùy xe, viết bằng `{{MODEL_DEPOSIT:…}}`. Xe không cần cọc thì A1 ghi "Không cần".                                                                                                                                                                                                                            | `bikes.deposit`, `bikes.depositNone`                                  |
| Giao xe               | Giao xe tới khách sạn miễn phí trong `{{DELIVERY_FREE_DISTANCE}}`. Xa hơn thì tính `{{DELIVERY_FEE_PER_KM}}` cho mỗi km vượt, làm tròn tới km gần nhất. Nếu `values` cho thấy một trong hai số là 0, A1 dùng câu khác: khi đó bài không viết câu có số, chỉ nói tiệm giao xe tới khách sạn và dẫn tới trang bảng giá. | `prices.delivery`, `prices.deliveryAlwaysFree`, `prices.deliveryPaid` |
| Phí giao tính thế nào | Phí giao xe tính theo quãng đường đi thực tế trên đường, không theo đường chim bay.                                                                                                                                                                                                                                   | `prices.deliveryMap`                                                  |
| Trả xe trễ            | Trễ dưới 1 giờ thì miễn phí. Sau đó, mỗi giờ bắt đầu tính theo giá giờ của xe (`{{MODEL_HOUR:…}}`), và mỗi ngày trễ không quá giá một ngày của gói khách đang thuê.                                                                                                                                                   | `prices.late`                                                         |
| Hợp đồng              | Bản hợp đồng khách ký tại tiệm là bản song ngữ Việt–Anh.                                                                                                                                                                                                                                                              | `pages.terms.signedNote`                                              |
| Giờ mở cửa            | Chỉ viết bằng `{{OPENING_HOURS}}`.                                                                                                                                                                                                                                                                                    | `footer.hours`                                                        |
| Liên hệ               | Khách nhắn tin với tiệm qua ứng dụng chat. Trong bài dùng khối `::chat`; không liệt kê tên ứng dụng, số điện thoại hay ID, vì tiệm đổi chúng trong A2.                                                                                                                                                                | `chat.articleLabel`, `pages.contact.chatHeading`                      |

### B. Đã chốt trong thiết kế, A1 chưa có câu

Nguồn: `docs/superpowers/specs/2026-12-11-motorent-design.md` (thiết kế đã duyệt) và `docs/hop-dong/mau-hop-dong.md`. Chỉ nói cách tiệm làm; không nêu điều luật nào làm lý do. Dòng ghi "(đề xuất)" là đề xuất của Claude trong thiết kế mà chủ tiệm chưa phản đối: nói đúng như câu ở đây, không nói chắc hơn.

| Chủ đề            | Được nói                                                                                                                                 | Nguồn                                                                                                                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hộ chiếu          | Tiệm không giữ bản gốc hộ chiếu hay căn cước của khách. Khi làm hợp đồng, tiệm chụp ảnh giấy tờ; tiền cọc tùy xe.                        | Thiết kế §5.2 (dòng "Đảm bảo khi thuê": B, chụp giấy tờ + tiền cọc), §3 ("Tiệm lại giữ bản gốc hộ chiếu hoặc CCCD" là thất bại), §6.6.3 khung 4 ("Không giữ hộ chiếu của bạn"); mẫu hợp đồng mục 9 |
| Giữ xe            | Khách không đặt xe hay trả tiền trên web. Khách xem xe trên web rồi nhắn tin cho tiệm; tiệm giữ xe cho khách.                            | Thiết kế §3 (không làm: đặt hay giữ xe trên A1, thanh toán online), §5.2 (dòng "Khách giữ xe thế nào": đơn giữ do nhân viên tạo)                                                                   |
| Một ngày thuê     | Một ngày thuê là 24 giờ, tính từ giờ nhận xe.                                                                                            | Thiết kế §6.3.2; mẫu hợp đồng mục 6                                                                                                                                                                |
| Gia hạn (đề xuất) | Muốn gia hạn, khách nhắn tin cho tiệm. Tiệm gia hạn khi xe còn trống, bằng một phụ lục gắn vào hợp đồng. Không hứa chắc là gia hạn được. | Thiết kế §6.3.1: đề xuất của Claude mà chủ tiệm chưa phản đối, chưa phải quy tắc đã chốt; A2 kiểm lịch xe và có thể từ chối khi trùng đơn giữ của khách khác. Mẫu hợp đồng phần 5                  |

### C. Bằng lái và luật giao thông

Chủ tiệm duyệt ngày 30/12/2026 cùng bài "Cần bằng lái nào để chạy xe máy ở Việt Nam?". Tiệm đối chiếu nguồn lần cuối ngày 30/12/2026. Bài nào nói những điều này thì kết thúc bằng mục "Nguồn", và ghi là thông tin chung, không phải tư vấn pháp lý. Chưa có luật sư xem.

| Chủ đề                   | Được nói                                                                                                                                                                                                    | Nguồn                                                                                                                                                          |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bằng cho xe của tiệm     | Mọi xe của tiệm, kể cả xe điện, cần bằng xe máy hạng A1 trở lên. Bằng ô tô không dùng cho xe máy.                                                                                                           | Hạng bằng của từng dòng xe trong A2; [Luật TTATGTĐB, bản hợp nhất 55/VBHN-VPQH](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/55-vbhn-vpqh.pdf), Điều 57 |
| Hạng A1                  | Xe máy hai bánh tới 125 cc hoặc xe điện tới 11 kW; người lái từ 18 tuổi.                                                                                                                                    | [Luật TTATGTĐB, bản hợp nhất 55/VBHN-VPQH](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/55-vbhn-vpqh.pdf), Điều 57 và 59                                |
| Xe điện được miễn bằng   | Chỉ xe thiết kế chạy không quá 50 km/h (và động cơ không quá 4 kW). Xe điện của tiệm nhanh hơn nên cần bằng.                                                                                                | [Luật TTATGTĐB, bản hợp nhất 55/VBHN-VPQH](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/55-vbhn-vpqh.pdf), Điều 34 và 57                                |
| Giấy tờ khách cần        | Bằng Việt Nam hạng A1 hoặc A; hoặc IDP theo Công ước 1968 có dấu ở hạng xe máy, đi cùng bằng gốc. Cả hai còn hạn.                                                                                           | [Luật TTATGTĐB, bản hợp nhất 55/VBHN-VPQH](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/55-vbhn-vpqh.pdf), Điều 57                                      |
| Nước trong Công ước 1968 | Có: Anh, Pháp, Đức, Ý, Hà Lan, Nga, Thái Lan. Không: Mỹ, Canada, Úc, New Zealand, Nhật Bản, Trung Quốc, Ấn Độ, Ireland; Tây Ban Nha đã ký nhưng chưa phê chuẩn. Nước khác thì xem danh sách trước khi viết. | [Danh sách của Liên Hợp Quốc](https://treaties.un.org/pages/ViewDetailsIII.aspx?src=TREATY&mtdsg_no=XI-B-19&chapter=11)                                        |
| Khách Hàn Quốc           | IDP của Hàn Quốc được công nhận từ 23/7/2023 theo thỏa thuận riêng; thẻ bằng lái in tiếng Anh thì không thuộc thỏa thuận này.                                                                               | [Báo Điện tử Chính phủ](https://baochinhphu.vn/dieu-kien-su-dung-giay-phep-lai-xe-han-quoc-tai-viet-nam-102231128105255028.htm)                                |
| Đổi sang bằng Việt Nam   | Dành cho người sống, làm việc hoặc học ở Việt Nam, có thị thực hoặc thẻ còn từ 90 ngày. Khách ngắn ngày thường không đổi được.                                                                              | [Thông tư 108/2026/TT-BCA](https://phapluat.gov.vn/legal-documents/6423e210-7ffe-11f1-a6e4-33cf5e12fa5a), Điều 24                                              |
| Không có bằng hợp lệ     | Là phạm luật và có thể bị phạt; bảo hiểm du lịch có thể từ chối chi trả. Không ghi số tiền phạt. Không nói tiệm xử lý thế nào.                                                                              | [Luật TTATGTĐB, bản hợp nhất 55/VBHN-VPQH](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/55-vbhn-vpqh.pdf), Điều 9                                       |
| Mũ bảo hiểm, rượu bia    | Người lái và người ngồi sau đều đội mũ và cài quai. Không được có cồn khi lái xe.                                                                                                                           | [Luật TTATGTĐB, bản hợp nhất 55/VBHN-VPQH](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/55-vbhn-vpqh.pdf), Điều 33 và Điều 9                            |

## Điều không được nói

- Bất kỳ câu nào nói hay ngụ ý rằng không cần bằng lái (thiết kế §3: web ghi "không cần bằng lái" là thất bại).
- Con số giá, phí giao, tiền cọc, quãng đường giao miễn phí hay giờ mở cửa gõ tay (thiết kế §6.5: bài viết không ghi cứng con số).
- Đặt xe online, trả tiền hay đặt cọc qua web, giữ chỗ tự động.
- Để lại hộ chiếu hay căn cước làm cọc.
- Số điện thoại, ID chat, địa chỉ tiệm gõ tay. Dùng `::chat`, hoặc dẫn link tới trang liên hệ.
- Chữ, ảnh hay đánh giá lấy từ trang của tiệm khác.

## Chưa chốt — hỏi chủ tiệm

Agent không viết những điều này cho tới khi chủ tiệm chốt câu chữ và chép vào mục "Điều được nói". Nếu bài cần tới, agent bỏ qua hoặc mời khách nhắn tin cho tiệm (`::chat`), rồi ghi vào báo cáo cuối.

- **Người lái không có bằng hợp lệ:** thiết kế §5.2 chốt cho thuê kèm cam kết tự chịu trách nhiệm (mục 10 của mẫu hợp đồng, bản nháp chờ luật sư), nhưng chưa có câu chữ cho web. Không viết gì về việc này trên web khi chủ tiệm chưa chốt câu.
- **Phạt nguội, hư hỏng, mất đồ:** ai trả và trừ vào cọc thế nào (mẫu hợp đồng, điều 3 và 4, chờ luật sư).
- **Mũ bảo hiểm, áo mưa:** kèm mấy cái, có tính tiền không (biên bản giao xe chỉ ghi số lượng).
- **Xăng và pin:** mức xăng hay pin lúc giao và lúc trả (biên bản chỉ ghi mức, chưa có quy tắc nói với khách); chỗ sạc xe điện.
- **Tiền khi gia hạn hay trả xe sớm:** cách tính lại tiền, có hoàn tiền không.
- **Mức phạt và các luật giao thông khác ở Việt Nam** (ngoài mục C): chưa có nguồn chính thức trong bảng.
- **Ảnh giấy tờ lưu bao lâu:** mẫu hợp đồng, điều 5, chờ luật sư.
