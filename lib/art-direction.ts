import { artReviewScope, criteriaFor, fold, reviewKind, type Asset, type Criterion, type Kind } from './domain';

const focusByKind: Partial<Record<Kind, string>> = {
  'UI thuần': 'Xét khả năng đọc và thứ tự chú ý của chữ, biểu tượng, nút và trạng thái thuộc tiêu chí. Với ảnh tĩnh, ghi nhận về thao tác và luồng dưới dạng giả thuyết cần playtest.',
  'Nhân vật': 'Đánh giá khả năng nhận diện nhân vật ở kích thước trong game. Chọn dấu hiệu liên quan như silhouette, tư thế, khối chính, chất liệu hoặc tương phản với nền.',
  'Vật thể': 'Đánh giá khả năng nhận diện công năng và đặc trưng hình khối của vật thể ở kích thước trong game. Chọn dấu hiệu hình khối, tỷ lệ, ánh sáng hoặc chất liệu theo tiêu chí.',
  'Background': 'Xét lớp không gian, điểm mốc và vùng yên có liên quan đến tiêu chí. Đánh giá nền có hỗ trợ chủ thể, lối đi hoặc UI dễ đọc trong ngữ cảnh hay không.',
  'Font / Text': 'Xét khả năng đọc nét chữ và dấu tiếng Việt, khoảng cách chữ hoặc dòng, phân cấp chữ và tương phản với nền theo tiêu chí. Dùng kích thước hiển thị trong game khi có.',
  'Art Effect': 'Xét hình dáng, vùng sáng chính, màu và độ tách giữa các lớp của hiệu ứng theo tiêu chí. Chỉ nhận xét chuyển động hoặc thời lượng khi có dữ liệu thể hiện.',
};

const gameVisuals: Partial<Record<Criterion, string>> = {
  color: 'Game Visuals. Xét tương phản sáng tối trước khi quy vấn đề cho sắc màu. Xác định vai trò của màu và độ bão hòa. Nếu màu biểu thị độ hiếm, nhóm hay trạng thái, kiểm tra xem hình dạng, biểu tượng hoặc nhãn có truyền cùng ý nghĩa không.',
  contrast: 'Game Visuals. Xác định dấu hiệu người chơi cần thấy trước. Xét độ tách của dấu hiệu đó so với nền và VFX. Khi cần, đề xuất đối chiếu ảnh xám hoặc xem thu nhỏ ở kích thước game.',
  detail: 'Game Visuals. Kiểm tra chi tiết có dẫn mắt vào chủ thể hay cạnh tranh với vùng chơi. Xét khả năng phân biệt hình và bề mặt khi xem thu nhỏ.',
  interaction: 'Game Visuals. Kiểm tra dấu hiệu nhìn thấy của trạng thái tương tác như chọn, khóa hay đã nhận. Khi màu mang thông tin, kiểm tra thêm sự khác nhau về hình dạng, biểu tượng hoặc nhãn.',
  icon: 'Game Visuals. Khi icon dùng màu để phân nhóm hoặc báo trạng thái, kiểm tra dấu hiệu phân biệt qua hình dạng, biểu tượng hoặc giá trị sáng tối ở kích thước game.',
};

const shotFocus: Partial<Record<Criterion, string>> = {
  layout: 'Xét điểm nhìn, khoảng hướng nhìn, cỡ cảnh và phần chủ thể nằm trong khung đích nếu tỷ lệ đích đã biết.',
  perspective: 'Xét góc nhìn, cỡ cảnh, tỷ lệ chủ thể và chiều sâu theo dấu hiệu nhìn thấy.',
  detail: 'Xét phần chi tiết nào đang dẫn mắt vào điểm nhìn và mức độ rõ của chủ thể qua các lớp cảnh.',
  contrast: 'Xét khoảng tách sáng tối giữa chủ thể và nền, vùng nét nếu nhìn thấy, và các điểm sáng cạnh tranh với chủ thể.',
  color: 'Xét quan hệ sáng tối, độ bão hòa và tông màu có phục vụ điểm nhìn và tâm trạng đã nêu không.',
  render: 'Xét hướng sáng, tách lớp chủ thể và vùng mất chi tiết do cháy sáng hoặc chìm trong bóng.',
};

const composition = 'Critique Composition. Kiểm tra phân bố trọng lượng thị giác, khoảng trống giữa nhóm so với khoảng đệm bên trong, nhịp lặp hàng cột và sự gần nhau của các thành phần liên quan. Chọn điểm liên quan đến vùng đang review. Đề xuất thay đổi cụ thể về căn lề, khoảng đệm hoặc cách nhóm khi có căn cứ.';
const rewardGrouping = 'Với popup nhận thưởng, xem nút Nhận và khung quà có đọc thành một nhóm không. Giữ nút đủ gần khung để nối mạch đọc và chừa một khoảng hở dọc rõ để hai phần tử có ranh giới. Khi căn dưới khung, theo trục thị giác như đỉnh nhô của khung nếu có; nếu khung không có dấu trục, dùng tâm ngang. Xét khoảng trống tới mép dưới khi thấy ranh giới màn hình và dụng ý của nút neo dưới. Cần ảnh trong game để kết luận có vướng vùng an toàn thiết bị.';
const uiReview = 'Design Review. Xác định hành động chính của màn. Xếp góp ý theo ảnh hưởng tới hành động đó. Nêu chi tiết thấy được, thay đổi cụ thể và lý do. Khi có nhiều phương án, đối chiếu cùng tiêu chí và chỉ ra điểm khác biệt quan trọng. Với ảnh tĩnh, ghi giả thuyết hành vi để kiểm tra.';
const shotLimits = 'Nhận xét theo ảnh hiện có. Các suy luận về chuyển động máy, nối cảnh, ống kính hay thông số DOF cần clip hoặc dữ liệu từ engine để kiểm chứng.';
const iconReview = {
  name: 'Review Game Icon',
  instructions: [
    'Review được từ một ảnh. Khi chưa có mẫu đã duyệt, vẫn ghi điểm nên giữ, vấn đề thấy được và cách sửa. Giới hạn kết luận về độ đồng bộ khi chưa thấy cả bộ.',
    'Dựa vào công dụng đã xác nhận. Nhìn dáng ngoài và mảng sáng tối trước, rồi chỉ ra dấu hiệu giúp nhận ra vật thể, giá trị hoặc thao tác. Nêu giả định nếu công dụng còn mơ hồ. Giữ chi tiết định danh và đề xuất lược chi tiết trang trí khi nó làm khó đọc ở cỡ nhỏ.',
    'Kiểm tra hình dáng, đường viền, độ tách các mảng sáng tối, màu, khối và chất liệu theo đúng tiêu chí. Chỉ so với mẫu icon đã chọn khi mẫu đó phù hợp. Bỏ qua lề trong suốt, bóng mờ và hạt sáng khi ước lượng khung bao. Giữ tỷ lệ hình khi thu nhỏ.',
    'Chỉ review phần hình của icon. Dành nhận xét về vị trí trên màn, nền, khoảng đệm của ô, nhãn số lượng, lớp phủ và tình huống trong game cho lượt review UI hoặc Background. Thiếu ảnh ghép game, thông số cỡ thật hoặc ảnh cùng bộ không làm thiếu căn cứ để nhận xét icon rời. Dùng bản thu nhỏ mô phỏng để kiểm tra dấu hiệu nào còn đọc được.',
  ].join(' '),
};
type DirectionAsset=Pick<Asset,'name'|'kind'|'game'|'screen'|'usage'>;

const characterReviewFocus: Partial<Record<Criterion, string>> = {
  shape: 'Ở cỡ sử dụng, đọc silhouette và mảng lớn trước khi dựa vào tên. Chỉ rõ dáng đầu, mặt, đạo cụ hoặc bộ phận phát skill giúp nhận ra loài, vai trò và cá tính theo brief. Khi có đủ ba cấp của cùng skin, so riêng Lv1 → Lv2 và Lv2 → Lv3 ở cùng cỡ, góc và pha. Xem dấu hiệu nào được giữ và thay đổi nào đọc được trong dáng ngoài hoặc chi tiết chính. Chỉ so mức tương đồng thiết kế khi có mẫu đối chứng thực sự được cung cấp và nêu tổ hợp chi tiết cụ thể.',
  perspective: 'Đánh giá riêng góc camera và chức năng của pose. Lần theo trục đầu, thân và khớp để đọc khối gần–xa, điểm tì của tay vào vũ khí và hướng phát lực theo brief. Với thú bốn chân, kiểm tra nối chân trước ở vai và chân sau ở hông. Đối chiếu các phần bị che với động tác trước khi đề xuất tách chi. Từ một ảnh tĩnh, chỉ nhận xét pha nhìn thấy.',
  detail: 'Ưu tiên mặt, đường bao và bộ phận phát skill ở đúng cỡ dùng. Gọi tên chi tiết cần giữ, gom hoặc lược khi họa tiết nhỏ làm rối hình. Khi có bản ghép ngoại trang ở cùng pose, kiểm tra cánh hoặc phụ kiện có che mặt, vai hay vùng phát skill không.',
  render: 'Dùng sáng tối và cạnh tiếp giáp để kiểm tra khối, chất liệu và độ tách lớp ở cỡ dùng. Khi có nhiều cấp ở cùng góc và pha, xem thay đổi chất liệu có làm rõ từng bước lên cấp và còn giữ nhận diện.',
  color: 'Gộp chuyển sáng tối trong cùng một họ màu. Kiểm tra mảng chủ đạo, điểm nhấn và độ tách ở kích thước dùng. Khi so nhiều cấp của cùng skin, xét xem đổi màu có đi kèm thay đổi đáng kể về khối hoặc chất liệu. Giữ màu nhận diện nếu brief yêu cầu.',
};

const fishingCharacterFocus: Partial<Record<Criterion, string>> = {
  shape: 'Với skin bắn cá có ba cấp, chỉ đổi màu chưa đủ để phân cấp. Nếu có bản ghép cánh, xem Lv3 thêm một lần khi tháo và lắp cánh ở cùng cỡ, góc và pha để kiểm tra dấu hiệu định danh còn đọc được.',
  perspective: 'Với pose gốc game bắn cá, xem chính diện từ trên cao qua đỉnh đầu, trục thân và thứ tự chồng khối. Khoảng 20% lộ mũi chân là mốc tham khảo cho dáng người cơ sở. Điều chỉnh theo các dáng bước, trụ, đá và bay. Với thú, lần trục đầu–vai–lưng–hông; chân sau khuất có thể phù hợp khi góc và động tác giải thích được.',
  color: 'Với bảng màu nhân vật game bắn cá, ưu tiên tối đa 4 họ màu và giới hạn 5. Dùng mục tiêu khoảng 75% mảng chủ đạo và 25% mảng phụ làm mốc theo brief. Ghi là ước lượng nếu thiếu số đo và xét bảng màu trên bản nhân vật gốc trước khi ghép cánh hoặc FX.',
};

const pureUiCriteria = criteriaFor('UI thuần');

export function reviewScopeGuidance(kind: Kind) {
  const scope=artReviewScope(kind);
  if(scope==='standalone')return 'Chỉ đánh giá artwork hoặc vùng đã tách của chính nó. Nhận xét theo hình đã cung cấp và dùng thông tin đã khai báo để hiểu mục đích. Thiếu ảnh ghép vào game không phải lý do hoãn, hạ điểm hay gắn nhãn thiếu ngữ cảnh. Để xem độ rõ khi ghép với nền hoặc UI, dùng lượt review riêng cho màn hoặc nền.';
  if(scope==='contextual')return 'Xem artwork trong bố cục, nền hoặc vị trí sử dụng. Dùng toàn màn và ảnh liên quan nếu có. Khi chưa thấy cách đặt thực tế, vẫn nhận xét phần nhìn được và nêu rõ thông tin cần thêm cho kết luận phụ thuộc vào cách ghép.';
  return '';
}

export function characterReviewGuidance(asset: DirectionAsset, regionKind: Kind | undefined, criterion: Criterion) {
  const focus = characterReviewFocus[criterion];
  const kind = reviewKind(asset.kind, regionKind);
  const characterInUi = kind === 'UI có nhân vật' && !pureUiCriteria.includes(criterion);
  if (!focus || (kind !== 'Nhân vật' && !characterInUi)) return '';
  const role = fold([asset.name, asset.usage, asset.screen].join(' | ')).replace(/[_-]/g, ' ');
  const gunSkin = /\bgun\s*skin\b/.test(role);
  const decorative = !gunSkin && /\btrang\s+tri\b/.test(role);
  const fishingGame = gunSkin || (!decorative && /\bban\s+ca\b/.test(fold([asset.game, asset.screen, asset.usage].join(' ')).replace(/[_-]/g, ' ')));
  return [
    characterInUi && 'Xét phần nhân vật nhìn thấy trong UI theo tiêu chí đang chọn. Dùng nền, chữ và hiệu ứng làm ngữ cảnh khi chúng ảnh hưởng trực tiếp đến độ rõ của nhân vật.',
    focus,
    'Chọn mức nhận xét theo giai đoạn được ghi trong brief. Với sketch, ưu tiên dáng và ý đồ. Khi chưa thấy đủ cấp hoặc góc, ghi nhận phần đã xem.',
    characterInUi&&criterion==='render'&&'Nếu có ảnh tích hợp, xem khung cắt, lớp ghép hoặc FX ảnh hưởng ra sao đến cách đọc nhân vật.',
    fishingGame && fishingCharacterFocus[criterion],
  ].filter(Boolean).join(' ');
}

function directionContext(asset:DirectionAsset, regionKind:Kind|undefined, criterion:Criterion) {
  const kind = reviewKind(asset.kind,regionKind);
  const isUiCriterion = pureUiCriteria.includes(criterion);
  const focus = kind === 'UI có nhân vật'
    ? (isUiCriterion ? focusByKind['UI thuần'] : focusByKind['Nhân vật'])
    : focusByKind[kind];
  const hasShotContext = /\b(?:cutscene|cinematic)\b|cảnh\s+(?:cắt|phim|điện ảnh)/iu
    .test(`${asset.screen} ${asset.usage} ${asset.name}`.replace(/[_-]/g, ' '));
  const sceneKind = kind === 'Background' || kind === 'Gameplay hỗn hợp' || kind === 'Chưa phân loại';
  const shot = hasShotContext && sceneKind ? shotFocus[criterion] : undefined;
  const useUiReview=(kind==='UI thuần'||kind==='UI có nhân vật')&&(criterion==='layout'||criterion==='interaction'||criterion==='event');
  return {kind,focus,shot,useUiReview};
}

export function artDirectionGuidance(asset:DirectionAsset, regionKind:Kind|undefined, criterion:Criterion) {
  const {kind,focus,shot,useUiReview}=directionContext(asset,regionKind,criterion);
  if(kind==='Icon')return `${iconReview.name}. ${iconReview.instructions}`;
  const standalone=artReviewScope(kind)==='standalone';
  return [
    standalone?'Game Art Director. Xem dáng tổng thể của artwork trước khi xét chi tiết theo tiêu chí.':'Game Art Director. Xác định vai trò vùng và mục tiêu màn, xem tổng thể trước khi xét chi tiết. Chỉ dùng phần hướng dẫn liên quan trực tiếp đến tiêu chí và vùng đang review.',
    focus ?? 'Suy ra thành phần đang review từ vùng, tiêu chí và ảnh toàn màn. Chỉ xét tương quan giữa các thành phần khi ảnh hưởng trực tiếp đến tiêu chí đã chọn.',
    characterReviewGuidance(asset, regionKind, criterion),
    criterion === 'layout' && composition+' '+rewardGrouping,
    useUiReview&&uiReview,
    !(standalone&&criterion==='contrast')&&gameVisuals[criterion],
    shot && `Art Director và quay phim game. ${shot} ${shotLimits}`,
    standalone?'Nêu rõ điểm nên giữ và vấn đề thấy được trong artwork.':'Khi có kích thước hiển thị trong game, đánh giá khả năng đọc ở kích thước đó. Nếu chưa biết, ghi cách kiểm tra lại trong game khi phù hợp. Mỗi góp ý nối một quan sát cụ thể ở đúng vùng với tác động, cách xử lý và cách kiểm tra lại nếu có. Nêu rõ điểm tốt nên giữ, vấn đề có căn cứ cần sửa hoặc đề xuất tùy chọn.',
    'Chỉ coi mẫu đã duyệt được cung cấp là chuẩn khi đúng tiêu chí, phiên bản và phạm vi áp dụng. Tôn trọng ngoại lệ có chủ ý. Chỉ báo cáo số đo và kết quả playtest có sẵn trong dữ liệu.',
  ].filter(Boolean).join('\n');
}

export function comparisonGuide(asset:DirectionAsset, regionKind:Kind|undefined, criterion:Criterion, previousGuide?:string) {
  const {kind,focus,shot,useUiReview}=directionContext(asset,regionKind,criterion);
  if(kind==='Icon')return iconReview;
  const guides:{name:string;instructions:string}[]=[];
  if(shot)guides.push({name:'Art Director và quay phim game',instructions:shot+' '+shotLimits});
  const production=/\b(?:ai[- ]generated|sprite sheet)\b|(?:tạo bằng ai|ảnh ai|bảng sprite)/iu.test(asset.usage);
  if(production&&(['icon','shape','render','detail'] as const).some(key=>key===criterion)) guides.push({
    name:'Game Image Generation Rules',
    instructions:'Xét độ rõ của silhouette khi thu nhỏ, nét nhìn thấy bị cắt và viền lem theo tiêu chí. Xét lề an toàn của tệp khi brief quy định. So với các đặc điểm cần giữ từ mẫu. Chỉ kết luận về định dạng, nền trong suốt, pivot hoặc các khung nếu có dữ kiện kỹ thuật tương ứng.',
  });
  if(criterion==='layout')guides.push({name:'Critique Composition',instructions:composition+' '+rewardGrouping});
  const readability=artReviewScope(kind)==='standalone'&&criterion==='contrast'?undefined:gameVisuals[criterion];
  if(readability)guides.push({name:'Game Visuals',instructions:readability});
  if(criterion==='render'||criterion==='color')guides.push({
    name:'Art Evaluation Rubric',
    instructions:criterion==='color'
      ?'Kiểm tra vai trò bảng màu, tương phản, tông ấm lạnh và độ đồng nhất với mẫu. Nêu vị trí và màu cụ thể làm căn cứ.'
      :'Kiểm tra bằng chứng nhìn thấy về ánh sáng, bề mặt, chất liệu, viền và sự nhất quán phong cách. Chọn dấu hiệu liên quan trực tiếp tiêu chí, tách lỗi cụ thể khỏi nhận định thẩm mỹ chung.',
  });
  if(!guides.length||criterion==='layout'||criterion==='icon'||criterion==='shape'||criterion==='render')guides.push({
    name:'Game Art Director',instructions:[
      focus || 'Xác định yếu tố cần đọc trước và đối chiếu hướng mỹ thuật, mục đích và ngoại lệ đã được cung cấp.',
      criterion==='layout'&&rewardGrouping,
    ].filter(Boolean).join(' '),
  });
  if(useUiReview)guides.push({name:'Design Review',instructions:uiReview+(criterion==='layout'?' '+rewardGrouping:'')});
  const previousIndex=guides.findIndex(guide=>guide.name===previousGuide);
  return guides[(previousIndex+1)%guides.length];
}
