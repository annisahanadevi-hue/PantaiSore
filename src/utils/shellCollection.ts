/**
 * Shells & Rare Stones Collection System for Sunset Beach VR (400-Meter Coastal Exploration)
 * Defines the 20 distinct seashells and 5 rare stones, their natural 3D positions along
 * the 400m beach, lore, scientific fun facts, and rarity tiers.
 */
import * as THREE from 'three';

export type CollectibleType = 'shell' | 'stone';
export type RarityLevel = 'Biasa' | 'Menarik' | 'Langka' | 'Legendaris';

export interface CollectibleItem {
  id: string;
  name: string;
  type: CollectibleType;
  subType: string;
  rarity: RarityLevel;
  colorTag: string;
  accentColor: string;
  position: THREE.Vector3;
  zoneHint: string;
  description: string;
  funFact: string;
}

export const SHELL_AND_STONE_LIST: CollectibleItem[] = [
  // ==========================================
  // 20 JENIS KERANG PANTAI (SEASHELLS)
  // ==========================================
  {
    id: 'shell_putih',
    name: 'Kerang Putih',
    type: 'shell',
    subType: 'white_clam',
    rarity: 'Biasa',
    colorTag: 'Putih Gading Mulus',
    accentColor: '#f8fafc',
    position: new THREE.Vector3(-92.0, 0.08, -8.2),
    zoneHint: 'Pesisir Pasir Emas Barat (Garis Pasir Basah)',
    description: 'Cangkang remis putih kapur gading yang halus dan bersih, terdampar di antara butiran pasir basah saat ombak surut.',
    funFact: 'Sering digunakan oleh kelomang kecil dan biota pesisir sebagai pelindung alami dari sengatan sinar surya.',
  },
  {
    id: 'shell_spiral',
    name: 'Kerang Spiral',
    type: 'shell',
    subType: 'turritella_spiral',
    rarity: 'Biasa',
    colorTag: 'Krem Cokelat Berulir',
    accentColor: '#d7ccc8',
    position: new THREE.Vector3(-144.0, 0.10, -4.5),
    zoneHint: 'Pesisir Pasir Emas Barat (Hamparan Pasir Terbuka Tepi Ombak)',
    description: 'Keong menara ramping berulir spiral tinggi bertingkat. Bentuk lancipnya memudahkan menembus endapan pasir dasar laut.',
    funFact: 'Dikenal sebagai Turritella, cangkang spiral ini dapat memiliki lebih dari 15 uliran lingkar sempurna.',
  },
  {
    id: 'shell_cokelat',
    name: 'Kerang Cokelat',
    type: 'shell',
    subType: 'brown_cockle',
    rarity: 'Biasa',
    colorTag: 'Cokelat Kayu Berusuk',
    accentColor: '#8d6e63',
    position: new THREE.Vector3(38.0, 0.12, 5.5),
    zoneHint: 'Gundukan Pasir Kering Tengah-Timur',
    description: 'Cangkang kerang cockle bergaris radial cokelat tanah yang sangat kokoh, tergeletak di undulasi pasir kering.',
    funFact: 'Cangkangnya yang tebal dan cembung mampu menahan hempasan ombak karang kuat selama bertahun-tahun.',
  },
  {
    id: 'shell_bergaris',
    name: 'Kerang Bergaris',
    type: 'shell',
    subType: 'banded_clam',
    rarity: 'Biasa',
    colorTag: 'Garis Konsentris Belang',
    accentColor: '#bcaaa4',
    position: new THREE.Vector3(-36.0, 0.08, -6.8),
    zoneHint: 'Pesisir Tengah-Barat (Batas Buih Ombak)',
    description: 'Kerang remis dengan pola garis-garis konsentris sejajar yang mencatat siklus pasang surut dan pertumbuhan musiman.',
    funFact: 'Setiap garis pada cangkangnya ibarat lingkaran tahun pohon, menandai fase pertumbuhan kerang di dasar laut.',
  },
  {
    id: 'shell_merah_muda',
    name: 'Kerang Merah Muda',
    type: 'shell',
    subType: 'pink_tellin',
    rarity: 'Menarik',
    colorTag: 'Merah Muda Mawar Lembut',
    accentColor: '#f48fb1',
    position: new THREE.Vector3(-62.0, 0.08, -7.5),
    zoneHint: 'Pesisir Pasir Emas Barat (Garis Pasir Halus)',
    description: 'Cangkang pipih tipis bak kelopak bunga mawar mekar dengan gradasi warna merah muda pastel yang sangat anggun.',
    funFact: 'Warna merah muda alaminya bersumber dari pigmen karotenoid mikroalga merah yang disaring dari air laut.',
  },
  {
    id: 'shell_kipas',
    name: 'Kerang Kipas',
    type: 'shell',
    subType: 'fan_scallop',
    rarity: 'Menarik',
    colorTag: 'Jingga Surya Beralur',
    accentColor: '#ff9800',
    position: new THREE.Vector3(15.0, 0.08, -5.8),
    zoneHint: 'Garis Pantai Tengah (Dekat Jalur Ombak Sunset)',
    description: 'Kerang scallop berusuk simetris melebar dengan sayap engsel yang khas. Memantulkan kilau senja keemasan.',
    funFact: 'Kerang kipas adalah perenang aktif di lautan; mereka mengatupkan kedua cangkangnya dengan cepat untuk meluncur.',
  },
  {
    id: 'shell_mutiara',
    name: 'Kerang Mutiara',
    type: 'shell',
    subType: 'pearl_oyster',
    rarity: 'Langka',
    colorTag: 'Kilap Nacre & Mutiara Putih',
    accentColor: '#e1bee7',
    position: new THREE.Vector3(-118.0, 0.08, -10.2),
    zoneHint: 'Teluk Ombak Barat (Garis Pasir Sangat Basah)',
    description: 'Tiram mutiara terbuka dengan lapisan dalam nacre kemilau pelangi serta butiran mutiara alami yang berkilau lembut.',
    funFact: 'Mutiara alami terbentuk ketika tiram melapisi partikel pasir dengan ribuan lapisan mikroskopis kristal aragonit.',
  },
  {
    id: 'shell_loreng',
    name: 'Kerang Loreng',
    type: 'shell',
    subType: 'tiger_cone',
    rarity: 'Menarik',
    colorTag: 'Corak Loreng Harimau',
    accentColor: '#e0a96d',
    position: new THREE.Vector3(88.0, 0.09, -7.2),
    zoneHint: 'Pesisir Timur (Dekat Rumpun Rumput Pantai)',
    description: 'Cangkang berbentuk kerucut mulus dengan corak belang loreng cokelat keemasan yang eksotis dan memikat.',
    funFact: 'Corak belang ini berfungsi sebagai kamuflase alami saat kerang berdiam di dasar pecahan karang koral.',
  },
  {
    id: 'shell_kuning',
    name: 'Kerang Kuning',
    type: 'shell',
    subType: 'yellow_cockle',
    rarity: 'Biasa',
    colorTag: 'Kuning Kenari Cerah',
    accentColor: '#ffee58',
    position: new THREE.Vector3(-12.0, 0.08, -6.5),
    zoneHint: 'Teluk Ombak Tengah (Hamparan Pasir Basah)',
    description: 'Cangkang cembung kecil berwarna kuning kenari cerah yang mencolok di atas hamparan pasir abu-abu keemasan.',
    funFact: 'Pigmen kuning cerahnya sangat tahan luntur dan tetap cemerlang meski terpapar terik matahari bertahun-tahun.',
  },
  {
    id: 'shell_ungu',
    name: 'Kerang Ungu',
    type: 'shell',
    subType: 'violet_snail',
    rarity: 'Menarik',
    colorTag: 'Ungu Lembayung Senja',
    accentColor: '#ab47bc',
    position: new THREE.Vector3(-78.0, 0.08, -9.5),
    zoneHint: 'Pesisir Barat (Garis Pasir Basah Tepi Laut)',
    description: 'Cangkang kubah spiral tipis dengan rona ungu violet laut dalam yang serasi dengan nuansa langit senja.',
    funFact: 'Dikenal sebagai Janthina, kerang ini mengapung di permukaan samudra menggunakan rakit gelembung udara buatannya.',
  },
  {
    id: 'shell_bintik',
    name: 'Kerang Bintik',
    type: 'shell',
    subType: 'spotted_cowrie',
    rarity: 'Menarik',
    colorTag: 'Porselen Bintik Tutul',
    accentColor: '#d4a373',
    position: new THREE.Vector3(104.0, 0.1, -8.0),
    zoneHint: 'Pesisir Timur (Garis Air Dekat Bebatuan Karang)',
    description: 'Kerang cowrie dengan permukaan super licin mengilap seperti porselen giok dihiasi totol-totol cokelat tua alami.',
    funFact: 'Mantel lunak hewan ini senantiasa menyelimuti cangkang saat hidup, menjaganya tetap terpoles licin tanpa lumut.',
  },
  {
    id: 'shell_panjang',
    name: 'Kerang Panjang',
    type: 'shell',
    subType: 'razor_clam',
    rarity: 'Menarik',
    colorTag: 'Silinder Cokelat Bambu',
    accentColor: '#a1887f',
    position: new THREE.Vector3(56.0, 0.08, -8.8),
    zoneHint: 'Pesisir Timur-Tengah (Garis Pasir Halus Tepi Ombak)',
    description: 'Cangkang kerang bambu memanjang ramping dengan permukaan licin keemasan yang menyerupai sebilah pisau cukur purba.',
    funFact: 'Kerang bambu mampu menggali dan menyelam masuk ke dalam pasir basah hingga kedalaman setengah meter dalam hitungan detik.',
  },
  {
    id: 'shell_bulat',
    name: 'Kerang Bulat',
    type: 'shell',
    subType: 'moon_snail',
    rarity: 'Biasa',
    colorTag: 'Kubah Bundar Mutiara Pasir',
    accentColor: '#cfd8dc',
    position: new THREE.Vector3(26.0, 0.08, -7.0),
    zoneHint: 'Pesisir Tengah (Garis Surut Air Laut)',
    description: 'Cangkang siput bulan berbentuk kubah membulat sempurna dengan pusar umbilikus yang halus dan warna krem pudar.',
    funFact: 'Memiliki kaki berotot sangat besar yang dapat mengembang melebihi ukuran cangkang untuk meluncur di atas pasir lunak.',
  },
  {
    id: 'shell_berduri',
    name: 'Kerang Berduri',
    type: 'shell',
    subType: 'spiny_murex',
    rarity: 'Langka',
    colorTag: 'Duri Radial Mengagumkan',
    accentColor: '#ffb74d',
    position: new THREE.Vector3(-158.0, 0.10, -4.0),
    zoneHint: 'Pesisir Pasir Emas Barat (Hamparan Pasir Terbuka Bebas Halangan)',
    description: 'Cangkang murex spektakuler dengan puluhan duri tajam melengkung yang mencuat dari setiap lingkar ulirannya.',
    funFact: 'Duri cangkang ini melindungi kerang dari predator ikan bertaring kuat dan mencegahnya hanyut oleh arus karang kencang.',
  },
  {
    id: 'shell_mungil',
    name: 'Kerang Mungil',
    type: 'shell',
    subType: 'mini_olive',
    rarity: 'Biasa',
    colorTag: 'Mungil Mengilap Permata',
    accentColor: '#ffe082',
    position: new THREE.Vector3(-22.0, 0.08, 4.0),
    zoneHint: 'Gundukan Pasir Kering Tengah',
    description: 'Cangkang zaitun mungil berukuran mini dengan kilau mengilap seperti manik-manik mutiara kecil yang berkilau.',
    funFact: 'Meskipun berukuran mungil, cangkangnya sangat padat dan sering dirangkai oleh penduduk pesisir menjadi kalung tradisional.',
  },
  {
    id: 'shell_besar',
    name: 'Kerang Besar',
    type: 'shell',
    subType: 'giant_conch',
    rarity: 'Langka',
    colorTag: 'Mahkota Raksasa Jingga Mawar',
    accentColor: '#ff8a65',
    position: new THREE.Vector3(135.0, 0.10, -3.5),
    zoneHint: 'Pesisir Timur (Pelataran Pasir Emas Terbuka Depan Karang)',
    description: 'Keong mahkota raksasa dengan bibir cangkang melebar megah berwarna merah muda jingga senja yang memukau.',
    funFact: 'Bila ditiup di ujung bibirnya, cangkang keong raksasa ini dapat menghasilkan bunyi terompet laut yang terdengar hingga 2 kilometer.',
  },
  {
    id: 'shell_laut_dalam',
    name: 'Kerang Laut Dalam',
    type: 'shell',
    subType: 'abyssal_biolum',
    rarity: 'Langka',
    colorTag: 'Bioluminesensi Sian Gelap',
    accentColor: '#00e5ff',
    position: new THREE.Vector3(-170.0, 0.10, -6.5),
    zoneHint: 'Pesisir Ujung Barat (Garis Pasir Bersih Berkilau Tepi Laut)',
    description: 'Cangkang langka dari palung laut dalam dengan alur mineral hitam yang memancarkan pendaran cahaya sian kebiruan.',
    funFact: 'Mengandung pigmen fotoprotein unik yang menyerap sinar matahari dan berpendar terang di kegelapan samudra dalam.',
  },
  {
    id: 'shell_emas',
    name: 'Kerang Emas',
    type: 'shell',
    subType: 'gilded_nautilus',
    rarity: 'Legendaris',
    colorTag: 'Emas Murni 24 Karat',
    accentColor: '#ffd700',
    position: new THREE.Vector3(160.0, 0.10, -2.5),
    zoneHint: 'Pesisir Pasir Emas Timur (Hamparan Luas Menghadap Sunset)',
    description: 'Fosil cangkang spiral nautilus purba berlapis mineral pirit keemasan murni. Memancarkan aura kemewahan tak ternilai.',
    funFact: 'Cangkang nautilus memiliki ruang-ruang internal bersekat yang mengikuti rumus matematis logaritmik Rasio Emas Fibonacci.',
  },
  {
    id: 'shell_pelangi',
    name: 'Kerang Pelangi',
    type: 'shell',
    subType: 'rainbow_abalone',
    rarity: 'Legendaris',
    colorTag: 'Kilau Opal Pelangi Holosentris',
    accentColor: '#26c6da',
    position: new THREE.Vector3(-125.0, 0.10, -2.5),
    zoneHint: 'Pesisir Pasir Emas Barat (Tepi Alur Ombak Bersih Bebas Halangan)',
    description: 'Cangkang paua abalone cekung dengan permukaan dalam membiaskan spektrum pelangi hijau, toska, biru, dan merah muda.',
    funFact: 'Kilauan pelangi tersebut tercipta dari fenomena difraksi cahaya pada ribuan lempengan mikroskopis kristal kalsium karbonat.',
  },
  {
    id: 'shell_langka_sunset',
    name: 'Kerang Langka Sunset',
    type: 'shell',
    subType: 'sunset_ombre_conch',
    rarity: 'Legendaris',
    colorTag: 'Gradasi Jingga-Ungu Senja',
    accentColor: '#ff5722',
    position: new THREE.Vector3(4.0, 0.1, -9.2),
    zoneHint: 'Tepat di Titik Refleksi Jalur Matahari Terbenam',
    description: 'Cangkang spiral paling langka di Sunset Beach, memiliki perpaduan gradasi warna matahari senja jingga, merah kirmizi, dan ungu.',
    funFact: 'Hanya terdampar di pesisir saat momen *Golden Hour* paling tenang ketika angin darat dan laut bertemu seimbang.',
  },

  // ==========================================
  // 5 KOLEKSI BATU UNIK (RARE BEACH STONES)
  // ==========================================
  {
    id: 'stone_kristal_biru',
    name: 'Batu Kristal Biru',
    type: 'stone',
    subType: 'blue_crystal',
    rarity: 'Langka',
    colorTag: 'Kristal Safir Berkilau',
    accentColor: '#00b0ff',
    position: new THREE.Vector3(-150.0, 0.12, 2.0),
    zoneHint: 'Pesisir Pasir Emas Barat (Pelataran Pasir Terbuka Bersih)',
    description: 'Batu mineral kristal heksagonal berwarna biru safir laut yang memancarkan pendaran kilau lembut di bawah cahaya matahari terbenam.',
    funFact: 'Terbentuk dari larutan hidrotermal kaya silika yang mendingin secara perlahan di bawah patahan karang purba bawah laut.',
  },
  {
    id: 'stone_amber',
    name: 'Batu Amber',
    type: 'stone',
    subType: 'golden_amber',
    rarity: 'Langka',
    colorTag: 'Resin Keemasan Transparan',
    accentColor: '#ffa000',
    position: new THREE.Vector3(-18.0, 0.14, 6.5),
    zoneHint: 'Dekat Pangkal Batang Kayu Terdampar Tengah (Pasir Terbuka)',
    description: 'Batu getah pohon purba membundar halus berwarna kuning keemasan tembus pandang yang memancarkan kehangatan sinar surya.',
    funFact: 'Batu amber adalah resin fosil pohon hutan purba berusia jutaan tahun yang terdampar setelah terbawa arus laut samudra luas.',
  },
  {
    id: 'stone_karang_merah',
    name: 'Batu Karang Merah',
    type: 'stone',
    subType: 'red_coral_stone',
    rarity: 'Menarik',
    colorTag: 'Merah Koral Berpori',
    accentColor: '#e53935',
    position: new THREE.Vector3(118.0, 0.10, -4.5),
    zoneHint: 'Pesisir Timur (Tepi Pasir Basah Terbuka Bebas Rintangan)',
    description: 'Batuan karang padat bertekstur kasar berongga alami dengan warna merah koral cerah yang kontras di atas pasir pantai.',
    funFact: 'Warna merah koral ini berasal dari kerangka kalsium karbonat polip karang laut dalam yang termineralisasi sempurna.',
  },
  {
    id: 'stone_lumut_hijau',
    name: 'Batu Lumut Hijau',
    type: 'stone',
    subType: 'green_moss_stone',
    rarity: 'Biasa',
    colorTag: 'Permukaan Beludru Lumut Hijau',
    accentColor: '#43a047',
    position: new THREE.Vector3(68.0, 0.16, 12.0),
    zoneHint: 'Bawah Naungan Rumpun Nyiur & Rumput Pantai (Pasir Terbuka)',
    description: 'Batuan pesisir berkontur alami yang ditumbuhi lapisan lumut hijau zamrud lembut di area teduh gundukan pasir belakang.',
    funFact: 'Lumut pesisir ini beradaptasi dengan uap garam udara laut dan mampu menahan kelembapan pasir di sekitarnya.',
  },
  {
    id: 'stone_sunset',
    name: 'Batu Sunset',
    type: 'stone',
    subType: 'sunset_tri_gem',
    rarity: 'Legendaris',
    colorTag: 'Spektrum Jingga-Merah-Ungu',
    accentColor: '#f06292',
    position: new THREE.Vector3(166.0, 0.12, -5.0),
    zoneHint: 'Pesisir Timur Terbuka (Tepi Garis Air Berkilau Senja Bebas Karang)',
    description: 'Batu permata akik laut langka dengan lapisan melingkar indah memadukan warna jingga senja, merah muda fuchsia, dan ungu twilight.',
    funFact: 'Dikenal sebagai "Permata Senja Abadi" oleh pelaut pesisir, karena setiap sudut potongannya memantulkan warna langit senja yang berbeda.',
  },
];

export const TOTAL_COLLECTIBLE_COUNT = SHELL_AND_STONE_LIST.length; // 25
export const TOTAL_SHELL_COUNT = 20;
export const TOTAL_STONE_COUNT = 5;

export const SHELL_ONLY_LIST = SHELL_AND_STONE_LIST.filter((i) => i.type === 'shell');
export const STONE_ONLY_LIST = SHELL_AND_STONE_LIST.filter((i) => i.type === 'stone');

// Backward compatibility aliases
export type CollectibleShell = CollectibleItem;
export const SHELL_SPECIES_LIST = SHELL_AND_STONE_LIST;

export function getCollectibleById(id: string): CollectibleItem | undefined {
  return SHELL_AND_STONE_LIST.find((item) => item.id === id);
}

const LOCAL_STORAGE_KEY = 'sunset_beach_collectibles_v2';

export function loadSavedCollectibles(): string[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn('Failed to load saved collectibles:', err);
  }
  return [];
}

export function saveCollectibles(ids: string[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(ids));
  } catch (err) {
    console.warn('Failed to save collectibles to localStorage:', err);
  }
}

export function clearCollectibles(): void {
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch (err) {
    console.warn('Failed to clear collectibles:', err);
  }
}
