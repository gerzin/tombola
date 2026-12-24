import type { Language } from '../i18n/use-language';
import { TombolaNumber } from './types';
import napoletanaNapolitan from './smorfia/smorfia_napoletana_neapolitan.json';
import napoletanaItalian from './smorfia/smorfia_napoletana_italian.json';
import napoletanaEnglish from './smorfia/smorfia_napoletana_english.json';
import sicilianaSicilian from './smorfia/smorfia_siciliana_sicilian.json';
import sicialianaItalian from './smorfia/smorfia_siciliana_italian.json';
import sicilianaEnglish from './smorfia/smorfia_siciliana_english.json';

export type SmorfiaEntry = {
    text: string;
    translation: Record<Language, string>;
};

type SmorfiaDict = Record<TombolaNumber, SmorfiaEntry>;

export const neapolitan_smorfia: SmorfiaDict = {} as SmorfiaDict;
export const sicilian_smorfia: SmorfiaDict = {} as SmorfiaDict;

// Merge Neapolitan smorfia
(Object.keys(napoletanaNapolitan) as unknown as TombolaNumber[]).forEach((num) => {
    neapolitan_smorfia[num] = {
        text: napoletanaNapolitan[num as unknown as keyof typeof napoletanaNapolitan],
        translation: {
            it: napoletanaItalian[num as unknown as keyof typeof napoletanaItalian],
            en: napoletanaEnglish[num as unknown as keyof typeof napoletanaEnglish],
        },
    };
});

// Merge Sicilian smorfia
(Object.keys(sicilianaSicilian) as unknown as TombolaNumber[]).forEach((num) => {
    sicilian_smorfia[num] = {
        text: sicilianaSicilian[num as unknown as keyof typeof sicilianaSicilian],
        translation: {
            it: sicialianaItalian[num as unknown as keyof typeof sicialianaItalian],
            en: sicilianaEnglish[num as unknown as keyof typeof sicilianaEnglish],
        },
    };
});
