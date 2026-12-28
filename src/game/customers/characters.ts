import type { Order } from '../mechanics/types';

export type HairStyle = 'short' | 'bald' | 'bun' | 'long' | 'spiky' | 'cap' | 'turban' | 'slick' | 'topi';
export type Extra =
  | 'tie' | 'glasses' | 'shades' | 'moustache' | 'backpack' | 'phone' | 'beard'
  | 'headband' | 'chain' | 'scarf' | 'belly' | 'muscles' | 'bindi' | 'pocket';

export interface CharacterDef {
  id: string;
  name: string;
  /** How the payment speaker and popup refer to them. */
  payer: string;
  skin: string;
  shirt: string;
  shirt2: string;
  pants: string;
  hair: HairStyle;
  hairColor: string;
  extras: Extra[];
  height: number;
  width: number;
  patience: number;
  bias: Partial<Order>;
  hello: string[];
  waiting: string[];
  angry: string[];
  happy: string[];
  voice?: 'v-meeting' | 'v-kadak' | 'v-cutting' | 'v-angry';
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'office', name: 'Sharma ji (Office)', payer: 'Sharma Ji', skin: '#c98a5b', shirt: '#dfeaf7', shirt2: '#c2203d', pants: '#2d3558',
    hair: 'slick', hairColor: '#1d1512', extras: ['tie', 'glasses'], height: 1, width: 1, patience: 0.92, bias: {},
    hello: ['Bhai jaldi, meeting hai!', 'Boss call pe hai, jaldi!'],
    waiting: ['Zoom pe hoon, camera off hai…', 'Bhai deadline aur chai, dono chahiye!'],
    angry: ['Late mark lagega mera!', 'HR ko CC kar dunga!'],
    happy: ['Ab meeting mein so sakta hoon!', 'Yeh hai asli motivation!'], voice: 'v-meeting',
  },
  {
    id: 'student', name: 'Bunty (Student)', payer: 'Bunty', skin: '#d59a6a', shirt: '#ff7a1a', shirt2: '#ffd23f', pants: '#35538f',
    hair: 'spiky', hairColor: '#241712', extras: ['backpack'], height: 0.95, width: 0.92, patience: 1.05, bias: { tea: 2 },
    hello: ['Bhaiya ek kadak chai, udhaar mein!', 'Exam hai, kadak banana!'],
    waiting: ['Assignment bhi bana doge?', 'Backlog se zyada wait yahan hai!'],
    angry: ['Attendance gayi meri!', 'Canteen hi theek thi!'],
    happy: ['Pakka topper banunga!', 'Khaate mein likh lo! …Accha, UPI.'], voice: 'v-kadak',
  },
  {
    id: 'uncle', name: 'Verma Uncle', payer: 'Verma Uncle', skin: '#b97a4e', shirt: '#f3e6c4', shirt2: '#8a5a2b', pants: '#6a5a4a',
    hair: 'bald', hairColor: '#d8d8d8', extras: ['glasses', 'moustache', 'belly', 'pocket'], height: 0.96, width: 1.14, patience: 1.12,
    bias: { sugar: 1 },
    hello: ['Chini kam daalna, BP hai!', 'Beta, chini zara kam!'],
    waiting: ['Humare zamane mein 50 paise ki thi…', 'Beta shaadi ho gayi tumhari?'],
    angry: ['Aaj kal ke bachche!', 'Papa ka number do apne!'],
    happy: ['Jeete raho beta!', 'Bilkul aunty jaisi banayi!'],
  },
  {
    id: 'auto', name: 'Raju (Auto)', payer: 'Raju Auto Wale', skin: '#a8683f', shirt: '#b98b4a', shirt2: '#8a6330', pants: '#5a4630',
    hair: 'cap', hairColor: '#2d1d14', extras: ['moustache', 'scarf'], height: 1, width: 1.04, patience: 0.96, bias: { size: 'cutting' },
    hello: ['Ek cutting laga fatafat!', 'Ek cutting aur laga!'],
    waiting: ['Meter chalu hai bhai!', 'Udhar nahi jaaunga, chai piyunga!'],
    angry: ['Double bhaada lagega!', 'Meter se chalega kya?!'],
    happy: ['Full tank ho gaya!', 'Chalo, ab Andheri bhi jaaunga!'], voice: 'v-cutting',
  },
  {
    id: 'gym', name: 'Vicky (Gym)', payer: 'Vicky Bhai', skin: '#c48457', shirt: '#17b890', shirt2: '#0e7c61', pants: '#23262f',
    hair: 'short', hairColor: '#17100d', extras: ['headband', 'muscles'], height: 1.06, width: 1.22, patience: 1, bias: { sugar: 0 },
    hello: ['Sugar-free chai milegi?', 'Bhai macros disturb mat karna!'],
    waiting: ['Jab tak 20 squats maar lun?', 'Protein hai kya isme?'],
    angry: ['Cortisol badh raha hai!', 'Gains jaa rahe hain bro!'],
    happy: ['Pump aa gaya bhai!', 'Clean chai, clean bulk!'],
  },
  {
    id: 'angry', name: 'Gupta ji (Gusse wale)', payer: 'Gupta Ji', skin: '#cc7f55', shirt: '#c62f2f', shirt2: '#7d1515', pants: '#3a3a42',
    hair: 'short', hairColor: '#3a3230', extras: ['beard', 'belly'], height: 1, width: 1.08, patience: 0.8, bias: { flavors: ['masala'] },
    hello: ['Bhai 10 minute se khada hoon!', 'Token number kya hai mera?!'],
    waiting: ['Main consumer court jaaunga!', 'Ek star review dunga!'],
    angry: ['BAS! Bahut ho gaya!', 'Manager ko bulao!'],
    happy: ['Hmm… theek thi. (10/10)', 'Accha chalo, maaf kiya.'], voice: 'v-angry',
  },
  {
    id: 'influencer', name: 'Pinky (Influencer)', payer: 'Pinky', skin: '#e0ab80', shirt: '#ff4f9a', shirt2: '#ffd1e6', pants: '#f7f1e6',
    hair: 'long', hairColor: '#5a2c1c', extras: ['shades', 'phone'], height: 0.96, width: 0.9, patience: 1, bias: { flavors: ['elaichi'] },
    hello: ['Bhaiya chai aesthetic honi chahiye!', 'Collab karoge? Free chai?'],
    waiting: ['Guys, wait karna padta hai…', 'Lighting acchi hai yahan!'],
    angry: ['Unfollow!', 'Story pe daal dungi!'],
    happy: ['Main character energy!', 'Reel viral, chai final!'],
  },
  {
    id: 'regular', name: 'Kaka (Roz wale)', payer: 'Kaka', skin: '#a96f45', shirt: '#fbfbf5', shirt2: '#e8e3d0', pants: '#f0ece0',
    hair: 'topi', hairColor: '#ececec', extras: ['moustache'], height: 0.97, width: 0.98, patience: 1.25, bias: { flavors: ['adrak'], sugar: 2 },
    hello: ['Wahi roz wali bana de!', 'Aaj bhi wahi, adrak wali!'],
    waiting: ['Akhbaar padh leta hoon…', 'Mausam accha hai aaj.'],
    angry: ['30 saal mein pehli baar…', 'Dil tod diya beta.'],
    happy: ['Wah! Mazaa aa gaya!', 'Yeh hui na baat!'],
  },
  {
    id: 'aunty', name: 'Kamla Aunty', payer: 'Kamla Aunty', skin: '#c4875c', shirt: '#7a2fb5', shirt2: '#ffb703', pants: '#5d1f8f',
    hair: 'bun', hairColor: '#2a1a16', extras: ['bindi', 'scarf'], height: 0.93, width: 1.06, patience: 1.08, bias: { sugar: 3 },
    hello: ['Beta chini thodi zyada!', 'Do rupaye kam karoge na?'],
    waiting: ['Sabzi wala bhi itna time nahi leta!', '₹20 ki chai? Loot hai beta!'],
    angry: ['Isse acchi main ghar pe banati!', 'Bhaav bhi zyada, time bhi zyada!'],
    happy: ['Recipe batao beta!', 'Kitty party ka order pakka!'],
  },
];

CHARACTERS.push(
  {
    id: 'rider', name: 'Imran (Delivery)', payer: 'Delivery Bhaiya', skin: '#b5754a', shirt: '#e23744', shirt2: '#2b2b33', pants: '#23262f',
    hair: 'cap', hairColor: '#17100d', extras: ['backpack', 'phone'], height: 1.01, width: 0.98, patience: 0.85, bias: { size: 'cutting' },
    hello: ['Order late ho jayega, jaldi!', 'Bhai udhaar likh le!'],
    waiting: ['Rating gir jayegi bhai!', 'Customer call kar raha hai…'],
    angry: ['1 star! Seedha 1 star!', 'Cancel! Sab cancel!'],
    happy: ['5 star tapri!', 'Udhaar nahi, UPI kar diya!'],
  },
  {
    id: 'friends', name: 'Rahul (Yaar log)', payer: 'Rahul', skin: '#d29566', shirt: '#2f6fed', shirt2: '#ffffff', pants: '#3b3f4a',
    hair: 'short', hairColor: '#1d1512', extras: ['chain'], height: 1.02, width: 1, patience: 1.1, bias: { sugar: 2 },
    hello: ['Chaar yaar, ek cutting!', 'Aaj mera treat hai… udhaar pe!'],
    waiting: ['Kal wala match dekha?', 'Startup idea hai: chai, par app pe!'],
    angry: ['Group mein daal dunga!', 'Chalo yaar, dusri tapri!'],
    happy: ['Bhai ne treat de di!', 'Goa plan pakka… next year.'],
  },
);

export const VIP_CHARACTER: CharacterDef = {
  id: 'vip', name: 'Superstar Rocky K.', payer: 'Rocky Superstar', skin: '#d79c6e', shirt: '#ffcf33', shirt2: '#fff3b8', pants: '#1a1a22',
  hair: 'slick', hairColor: '#120c0a', extras: ['shades', 'chain', 'scarf'], height: 1.08, width: 1.04, patience: 1.3, bias: {},
  hello: ['Naam toh suna hoga… ek SPECIAL!'],
  waiting: ['Autograph baad mein, pehle chai.', 'Vanity van mein aisi nahi milti.'],
  angry: ['Main apni agli film mein tapri jalaunga!'],
  happy: ['Picture abhi baaki hai, chai khatam!'],
};

export const EXPERT_CHARACTER: CharacterDef = {
  id: 'expert', name: 'Chai Expert Mishra', payer: 'Mishra Ji', skin: '#bd8257', shirt: '#2f6f4f', shirt2: '#d9b45b', pants: '#4b3a2a',
  hair: 'turban', hairColor: '#e4572e', extras: ['glasses', 'moustache', 'beard'], height: 1.02, width: 1.06, patience: 1.1, bias: {},
  hello: ['Main chai ka PhD hoon. Taazi chahiye!'],
  waiting: ['Ubaal ki awaaz… theek hai.', 'Assam ki patti hai ya Nilgiri?'],
  angry: ['Research paper mein likhunga ye!'],
  happy: ['Balance! Aroma! Bravo!'],
};

export const byId = (id: string) =>
  [...CHARACTERS, VIP_CHARACTER, EXPERT_CHARACTER].find((c) => c.id === id)!;
