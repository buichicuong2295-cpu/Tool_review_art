import { criteriaFor, type Asset, type Criterion, type Kind } from './domain';

const focusByKind: Partial<Record<Kind, string>> = {
  'UI thuần': 'Xét khả năng đọc và thứ tự chú ý của chữ, biểu tượng, nút và trạng thái thuộc tiêu chí. Với ảnh tĩnh, ghi nhận về thao tác và luồng dưới dạng giả thuyết cần playtest.',
  'Nhân vật': 'Đánh giá khả năng nhận diện nhân vật ở kích thước trong game. Chọn dấu hiệu liên quan như silhouette, tư thế, khối chính, chất liệu hoặc tương phản với nền.',
  'Vật thể': 'Đánh giá khả năng nhận diện công năng và đặc trưng hình khối của vật thể ở kích thước trong game. Chọn dấu hiệu hình khối, tỷ lệ, ánh sáng hoặc chất liệu theo tiêu chí.',
  'Icon': 'Ưu tiên khả năng nhận diện icon khi thu nhỏ. Đối chiếu silhouette, nét hoặc vai trò màu tùy tiêu chí. Xét khoảng đệm của ô UI khi ảnh trong game cho thấy cách bố trí.',
  'Background': 'Xét lớp không gian, điểm mốc và vùng yên có liên quan đến tiêu chí. Đánh giá nền có hỗ trợ chủ thể, lối đi hoặc UI dễ đọc trong ngữ cảnh hay không.',
  'Font / Text': 'Xét khả năng đọc nét chữ và dấu tiếng Việt, khoảng cách chữ hoặc dòng, phân cấp chữ và tương phản với nền theo tiêu chí. Dùng kích thước hiển thị trong game khi có.',
  'Art Effect': 'Xét hình dáng, vùng sáng chính, màu và độ tách của hiệu ứng theo tiêu chí. Dùng nền trong game khi có. Chỉ nhận xét chuyển động hoặc thời lượng khi có dữ liệu thể hiện.',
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
    'Khi có các icon cùng vai trò, ưu tiên kiểm tra cặp dễ nhầm ở cùng tỷ lệ và cùng nền. So tâm, kích thước phần hình nhìn thấy, độ lớn cảm nhận và khoảng hở của dấu hiệu nhận diện. Bỏ qua lề trong suốt, bóng mờ và hạt sáng khi ước lượng khung bao. Giữ tỷ lệ hình và tách khung UI khỏi hình chính.',
    'Khi có ảnh trong game, kiểm tra nền ô, nhãn số lượng và trạng thái có che dấu hiệu chính hay không. Ưu tiên cỡ hiển thị nhỏ nhất đã biết. Gọi ảnh xem thử là mô phỏng khi thiếu thông số thật. Chỉ áp dụng màu, chất liệu và khung của mẫu trong nhóm và phạm vi đã xác nhận.',
  ].join(' '),
};
type DirectionAsset=Pick<Asset,'name'|'kind'|'screen'|'usage'>;

export function reviewKind(assetKind: Kind, regionKind?: Kind): Kind {
  return !regionKind || regionKind === 'Chưa phân loại' ? assetKind : regionKind;
}

function directionContext(asset:DirectionAsset, regionKind:Kind|undefined, criterion:Criterion) {
  const kind = reviewKind(asset.kind,regionKind);
  const isUiCriterion = criteriaFor('UI thuần').includes(criterion);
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

export function iconReviewGuidance(guideName?: string) {
  return guideName === iconReview.name ? '' : `${iconReview.name}. ${iconReview.instructions}`;
}

export function artDirectionGuidance(asset:DirectionAsset, regionKind:Kind|undefined, criterion:Criterion) {
  const {kind,focus,shot,useUiReview}=directionContext(asset,regionKind,criterion);
  return [
    'Game Art Director. Xác định vai trò vùng và mục tiêu màn, xem tổng thể trước khi xét chi tiết. Chỉ dùng phần hướng dẫn liên quan trực tiếp đến tiêu chí và vùng đang review.',
    focus ?? 'Suy ra thành phần đang review từ vùng, tiêu chí và ảnh toàn màn. Chỉ xét tương quan giữa các thành phần khi ảnh hưởng trực tiếp đến tiêu chí đã chọn.',
    kind==='Icon'&&iconReviewGuidance(),
    criterion === 'layout' && composition+' '+rewardGrouping,
    useUiReview&&uiReview,
    gameVisuals[criterion],
    shot && `Art Director và quay phim game. ${shot} ${shotLimits}`,
    'Khi có kích thước hiển thị trong game, đánh giá khả năng đọc ở kích thước đó. Nếu chưa biết, ghi cách kiểm tra lại trong game khi phù hợp. Mỗi góp ý nối một quan sát cụ thể ở đúng vùng với tác động, cách xử lý và cách kiểm tra lại nếu có. Nêu rõ điểm tốt nên giữ, vấn đề có căn cứ cần sửa hoặc đề xuất tùy chọn.',
    'Chỉ coi mẫu đã duyệt được cung cấp là chuẩn khi đúng tiêu chí, phiên bản và phạm vi áp dụng. Tôn trọng ngoại lệ có chủ ý. Chỉ báo cáo số đo và kết quả playtest có sẵn trong dữ liệu.',
  ].filter(Boolean).join('\n');
}

export function comparisonGuide(asset:DirectionAsset, regionKind:Kind|undefined, criterion:Criterion, previousGuide?:string) {
  const {kind,focus,shot,useUiReview}=directionContext(asset,regionKind,criterion);
  const guides:{name:string;instructions:string}[]=[];
  if(shot)guides.push({name:'Art Director và quay phim game',instructions:shot+' '+shotLimits});
  const production=/\b(?:ai[- ]generated|sprite sheet)\b|(?:tạo bằng ai|ảnh ai|bảng sprite)/iu.test(asset.usage);
  if(production&&(['icon','shape','render','detail'] as const).some(key=>key===criterion)) guides.push({
    name:'Game Image Generation Rules',
    instructions:'Xét độ rõ của silhouette khi thu nhỏ, nét nhìn thấy bị cắt và viền lem theo tiêu chí. Xét lề an toàn của tệp khi brief quy định. So với các đặc điểm cần giữ từ mẫu. Chỉ kết luận về định dạng, nền trong suốt, pivot hoặc các khung nếu có dữ kiện kỹ thuật tương ứng.',
  });
  if(criterion==='layout')guides.push({name:'Critique Composition',instructions:composition+' '+rewardGrouping});
  const readability=gameVisuals[criterion];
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
  if(kind==='Icon')guides.push(iconReview);
  const previousIndex=guides.findIndex(guide=>guide.name===previousGuide);
  return guides[(previousIndex+1)%guides.length];
}
