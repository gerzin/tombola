import type { Language } from '@/lib/i18n/use-language';

/** The footer shows this almost all the time... */
export const DEFAULT_PHRASE: Record<Language, string> = {
    it: 'Divertiti a giocare a Tombola! 🎉',
    en: 'Have fun playing Tombola! 🎉',
};

export const EXTRA_PHRASES: Record<Language, string[]> = {
    it: [
        'Ambo, terno, quaterna… e tombola! 🏆',
        'Non ti distrarre, che il 90 fa paura! 😱',
        'Che fine ha fatto Aldo Catone? 🤨',
        "Il gioco d'azzardo può nuocere seriamente alla salute, soprattutto quando diventa compulsivo o patologico 🎲",
        'Controllate che Gianpiero non sia caduto 🍻',
        'Manca solo un numero… forse! 👀',
    ],
    en: [
        'Ambo, terno, quaterna… and tombola! 🏆',
        "Don't get distracted, 90 is scary! 😱",
        'Whatever happened to Aldo Catone? 🤨',
        'Gambling can seriously harm your health, especially when it becomes compulsive or pathological 🎲',
        "Check that Gianpiero hasn't fallen over 🍻",
        'Just one number to go… maybe! 👀',
    ],
};
