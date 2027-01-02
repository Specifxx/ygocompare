import type { Post } from "./types";
import { post as fakeCards } from "./fake-cards";
import { post as schedule } from "./release-schedule";
import { post as rarities } from "./rarities";
import { post as editions } from "./editions";
import { post as cardValue } from "./card-value";
import { post as whereToBuy } from "./where-to-buy";
import { post as giftGuide } from "./gift-guide";
import { post as blackFriday } from "./black-friday";
import { post as maestros } from "./magnificent-maestros";
import { post as rarityCollection5 } from "./rarity-collection-5";
import { post as gloriousVictors } from "./glorious-victors";

// Sealed only (2026-11-06): the posts that were card price tables are retired and 301 (next.config.js).
import { post as whenCheaper } from "./when-boxes-get-cheaper";
import { post as msrpGuide } from "./msrp";
export const POSTS: Post[] = [msrpGuide, whenCheaper, gloriousVictors, rarityCollection5, maestros, blackFriday, fakeCards, giftGuide, schedule, rarities, editions, cardValue, whereToBuy];
