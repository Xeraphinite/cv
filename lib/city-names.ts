/**
 * Cloudflare names cities in English. These are the ones around here in the
 * other languages: simplified Chinese, traditional Chinese, Japanese and Korean.
 */
const CITIES: Record<
	string,
	[zh: string, yue: string, ja: string, ko: string]
> = {
	Sapporo: ["札幌", "札幌", "札幌", "삿포로"],
	Hakodate: ["函馆", "函館", "函館", "하코다테"],
	Sendai: ["仙台", "仙台", "仙台", "센다이"],
	Tokyo: ["东京", "東京", "東京", "도쿄"],
	Yokohama: ["横滨", "橫濱", "横浜", "요코하마"],
	Kawasaki: ["川崎", "川崎", "川崎", "가와사키"],
	Saitama: ["埼玉", "埼玉", "さいたま", "사이타마"],
	Chiba: ["千叶", "千葉", "千葉", "지바"],
	Nagoya: ["名古屋", "名古屋", "名古屋", "나고야"],
	Kyoto: ["京都", "京都", "京都", "교토"],
	Osaka: ["大阪", "大阪", "大阪", "오사카"],
	Kobe: ["神户", "神戶", "神戸", "고베"],
	Hiroshima: ["广岛", "廣島", "広島", "히로시마"],
	Fukuoka: ["福冈", "福岡", "福岡", "후쿠오카"],
	Beijing: ["北京", "北京", "北京", "베이징"],
	Tianjin: ["天津", "天津", "天津", "톈진"],
	Shanghai: ["上海", "上海", "上海", "상하이"],
	Hangzhou: ["杭州", "杭州", "杭州", "항저우"],
	Ningbo: ["宁波", "寧波", "寧波", "닝보"],
	Nanjing: ["南京", "南京", "南京", "난징"],
	Suzhou: ["苏州", "蘇州", "蘇州", "쑤저우"],
	Hefei: ["合肥", "合肥", "合肥", "허페이"],
	Jinan: ["济南", "濟南", "済南", "지난"],
	Qingdao: ["青岛", "青島", "青島", "칭다오"],
	Dalian: ["大连", "大連", "大連", "다롄"],
	Shenyang: ["沈阳", "瀋陽", "瀋陽", "선양"],
	Harbin: ["哈尔滨", "哈爾濱", "ハルビン", "하얼빈"],
	Wuhan: ["武汉", "武漢", "武漢", "우한"],
	Changsha: ["长沙", "長沙", "長沙", "창사"],
	Zhengzhou: ["郑州", "鄭州", "鄭州", "정저우"],
	"Xi'an": ["西安", "西安", "西安", "시안"],
	Chengdu: ["成都", "成都", "成都", "청두"],
	Chongqing: ["重庆", "重慶", "重慶", "충칭"],
	Xiamen: ["厦门", "廈門", "厦門", "샤먼"],
	Fuzhou: ["福州", "福州", "福州", "푸저우"],
	Guangzhou: ["广州", "廣州", "広州", "광저우"],
	Shenzhen: ["深圳", "深圳", "深圳", "선전"],
	Dongguan: ["东莞", "東莞", "東莞", "둥관"],
	Foshan: ["佛山", "佛山", "仏山", "포산"],
	Zhuhai: ["珠海", "珠海", "珠海", "주하이"],
	Shantou: ["汕头", "汕頭", "汕頭", "산터우"],
	Chaozhou: ["潮州", "潮州", "潮州", "차오저우"],
	Taipei: ["台北", "台北", "台北", "타이베이"],
	Taichung: ["台中", "台中", "台中", "타이중"],
	Kaohsiung: ["高雄", "高雄", "高雄", "가오슝"],
	Seoul: ["首尔", "首爾", "ソウル", "서울"],
	Busan: ["釜山", "釜山", "釜山", "부산"],
	"San Francisco": ["旧金山", "三藩市", "サンフランシスコ", "샌프란시스코"],
	"Los Angeles": ["洛杉矶", "洛杉磯", "ロサンゼルス", "로스앤젤레스"],
	"New York": ["纽约", "紐約", "ニューヨーク", "뉴욕"],
	London: ["伦敦", "倫敦", "ロンドン", "런던"],
	Paris: ["巴黎", "巴黎", "パリ", "파리"],
};
/** Cities that are named like their country say it once. */
const ALONE = /^(HK|MO|SG|MC|VA)$/;
const LANGUAGES = ["zh", "yue", "ja", "ko"];
const COMMAS = ["，", "，", "、", ", "];

/** The city comes first in every language: "Sapporo, Japan", "札幌，日本" and "札幌、日本". */
export function placeName(
	{ country, city }: { country: string; city?: string | null },
	locale: string,
) {
	let name = country;
	try {
		name =
			new Intl.DisplayNames(locale, { type: "region" }).of(country) ?? name;
	} catch {
		// Cloudflare has codes of its own, such as T1 for Tor.
	}
	// "Hong Kong SAR China" is too long for a card.
	if (ALONE.test(country)) {
		try {
			return (
				new Intl.DisplayNames(locale, { type: "region", style: "short" }).of(
					country,
				) ?? name
			);
		} catch {
			return name;
		}
	}
	if (!city) return name;
	const language = LANGUAGES.indexOf(locale.split("-")[0]);
	const own = CITIES[city.normalize("NFD").replace(/\p{M}/gu, "")]?.[language];
	return `${own ?? city}${COMMAS[language] ?? ", "}${name}`;
}
