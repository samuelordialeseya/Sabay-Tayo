/* ==========================================================
   SABAY TAYO? — GAME DATA, SCENES, SPRITES, STAGE CUES & OUTCOMES
   1:1 faithful port of com.sabaytayo Java model & script data
   ========================================================== */

window.SabayData = (() => {
  const PRONOUNS = {
    HE_HIM: { label: 'He/Him', subject: 'he', object: 'him', possessive: 'his' },
    SHE_HER: { label: 'She/Her', subject: 'she', object: 'her', possessive: 'her' },
    THEY_THEM: { label: 'They/Them', subject: 'they', object: 'them', possessive: 'their' }
  };

  const BGM = {
    MENU: '/assets/AUDIO/bgm_main_menu.mp3',
    WARM: '/assets/AUDIO/closer_acoustic.mp3',
    COLD: '/assets/AUDIO/bgm_cold_melancholy.mp3',
    SUDDEN_BRAKE: '/assets/AUDIO/bgm_sudden_brake.mp3',
    AMBIENT: '/assets/AUDIO/sfx_rain_bus_loop.mp3'
  };

  const SFX = {
    BLIP: '/assets/AUDIO/sfx_text_blip.mp3',
    CLICK: '/assets/AUDIO/sfx_choice_click.mp3',
    HOVER: '/assets/AUDIO/sfx_hover.mp3',
    HORN: '/assets/AUDIO/sfx_bus_horn.mp3',
    BRAKE: '/assets/AUDIO/sfx_bus_brake.mp3',
    HEAD_THUD: '/assets/AUDIO/sfx_head_thud.mp3',
    HEAD_THUD2: '/assets/AUDIO/sfx_head_thud2.mp3',
    PHONE: '/assets/AUDIO/sfx_phone_notification.mp3'
  };

  const BG = {
    WIDE: '/assets/BACKGROUNDS/bg_bus_wide-shot.webp',
    CLOSEUP: '/assets/BACKGROUNDS/bg_bus_close-up.webp',
    EMPTY: '/assets/BACKGROUNDS/bg_bus_night_empty.webp',
    MENU: '/assets/BACKGROUNDS/bg_main_menu.webp'
  };

  const CG = {
    BUS_STOP_WAIT: '/assets/CG/cg_bus_stop_wait0.webp',
    BUS_STOP_WAIT1: '/assets/CG/cg_bus_stop_wait1.webp',
    BOARDING: '/assets/CG/cg_boarding_seat.webp',
    ASK_SEAT: '/assets/CG/cg_ask_seat.webp',
    TRAFFIC_WINDOW: '/assets/CG/cg_traffic_window.webp',
    SUDDEN_BRAKE: '/assets/CG/cg_sudden_brake.webp',
    QUIET_WINDOW: '/assets/CG/cg_rainy_window_quiet.webp',
    WARM_SMILE: '/assets/CG/cg_warm_earphone_smile.webp'
  };

  const MALE_SPRITES = {
    neutral: '/assets/MC/male_neutral.webp',
    sincere: '/assets/MC/male_sincere.webp',
    concerned: '/assets/MC/male_concerned.webp',
    smirk: '/assets/MC/male_smirk.webp',
    awkward: '/assets/MC/male_awkward.webp',
    deadpan: '/assets/MC/male_deadpan.webp',
    flustered: '/assets/MC/male_flustered.webp',
    laughing: '/assets/MC/male_laughing.webp',
    relieved_smile: '/assets/MC/male_relieved_smile.webp',
    surprised: '/assets/MC/male_surprised.webp'
  };

  const FEM_SPRITES = {
    neutral: '/assets/FEM-C/fem_neutral.webp',
    shy: '/assets/FEM-C/fem_shy_apologetic.webp',
    neutral_talking: '/assets/FEM-C/fem_neutral_talking.webp',
    warm_smile_1: '/assets/FEM-C/fem_warm_smile1.webp',
    warm_smile_2: '/assets/FEM-C/fem_warm_smile2.webp',
    flustered: '/assets/FEM-C/fem_flustered.webp',
    flustered_laugh: '/assets/FEM-C/fem_flustered_laugh.webp',
    laughing: '/assets/FEM-C/fem_laughing.webp',
    annoyed: '/assets/FEM-C/fem_annoyed.webp',
    surprised: '/assets/FEM-C/fem_surprised.webp',
    wince: '/assets/FEM-C/fem_wince.webp',
    wincing_talking: '/assets/FEM-C/fem_wincing_talking.webp',
    phone_looking: '/assets/FEM-C/fem_phone_looking.webp',
    neutral_earphones: '/assets/FEM-C/fem_neutral_earphones.webp',
    shy_earphones: '/assets/FEM-C/fem_shy_apologetic_earphones.webp',
    neutral_talking_earphones: '/assets/FEM-C/fem_neutral_talking_earphones.webp',
    warm_smile_1_earphones: '/assets/FEM-C/fem_warm_smile1_earphones.webp',
    warm_smile_2_earphones: '/assets/FEM-C/fem_warm_smile2_earphones.webp',
    flustered_earphones: '/assets/FEM-C/fem_flustered_earphones.webp',
    flustered_laugh_earphones: '/assets/FEM-C/fem_flustered_laugh_earphones.webp',
    laughing_earphones: '/assets/FEM-C/fem_laughing_earphones.webp',
    annoyed_earphones: '/assets/FEM-C/fem_annoyed_earphones.webp',
    surprised_earphones: '/assets/FEM-C/fem_surprised_earphones.webp',
    wince_earphones: '/assets/FEM-C/fem_wince_earphones.webp',
    wincing_talking_earphones: '/assets/FEM-C/fem_wincing_talking_earphones.webp'
  };

  // Exact set of existing VO files so the browser never makes 404 requests
  const EXISTING_VO = new Set([
    'vo_s01_mc_01.mp3','vo_s01_mc_02.mp3',
    'vo_s02_mc_blunt.mp3','vo_s02_mc_sarcastic.mp3','vo_s02_mc_sincere.mp3',
    'vo_s02_stranger_sarcastic_cold.mp3','vo_s02_stranger_sarcastic_warm.mp3',
    'vo_s02_stranger_sincere_cold.mp3','vo_s02_stranger_sincere_warm.mp3','vo_s02_stranger_sincere_warm_2.mp3',
    'vo_s03_mc_blunt.mp3','vo_s03_mc_sarcastic.mp3','vo_s03_mc_sincere.mp3',
    'vo_s03_stranger_01.mp3','vo_s03_stranger_blunt.mp3',
    'vo_s03_stranger_sarcastic_cold.mp3','vo_s03_stranger_sarcastic_warm.mp3',
    'vo_s03_stranger_sincere_cold.mp3','vo_s03_stranger_sincere_warm.mp3',
    'vo_s04a_stranger_01.mp3','vo_s04b_stranger_01.mp3',
    'vo_s05a_mc_blunt.mp3','vo_s05a_mc_flirty.mp3','vo_s05a_mc_intro.mp3','vo_s05a_mc_sarcastic.mp3','vo_s05a_mc_sincere.mp3',
    'vo_s05a_stranger_blunt_cold.mp3','vo_s05a_stranger_blunt_warm.mp3',
    'vo_s05a_stranger_flirty_cold.mp3','vo_s05a_stranger_flirty_warm.mp3','vo_s05a_stranger_intro.mp3',
    'vo_s05a_stranger_sarcastic_cold.mp3','vo_s05a_stranger_sarcastic_warm.mp3',
    'vo_s05a_stranger_sincere_cold.mp3','vo_s05a_stranger_sincere_warm.mp3',
    'vo_s05b_mc_blunt.mp3','vo_s05b_mc_sarcastic.mp3','vo_s05b_mc_sincere.mp3',
    'vo_s05b_stranger_blunt_cold.mp3','vo_s05b_stranger_blunt_warm.mp3',
    'vo_s05b_stranger_sarcastic_cold.mp3','vo_s05b_stranger_sarcastic_warm.mp3',
    'vo_s05b_stranger_sincere_cold.mp3','vo_s05b_stranger_sincere_warm.mp3',
    'vo_s06a_mc_blunt.mp3','vo_s06a_mc_flirty.mp3','vo_s06a_mc_sarcastic.mp3','vo_s06a_mc_sincere.mp3',
    'vo_s06a_stranger_01.mp3','vo_s06a_stranger_blunt_cold.mp3','vo_s06a_stranger_blunt_warm.mp3',
    'vo_s06a_stranger_flirty_cold.mp3','vo_s06a_stranger_flirty_warm.mp3',
    'vo_s06a_stranger_sarcastic_cold.mp3','vo_s06a_stranger_sarcastic_warm.mp3',
    'vo_s06a_stranger_sincere_cold.mp3','vo_s06a_stranger_sincere_warm.mp3',
    'vo_s06b_mc_01.mp3','vo_s06b_mc_blunt.mp3','vo_s06b_mc_sarcastic.mp3','vo_s06b_mc_sincere.mp3',
    'vo_s06b_stranger_01.mp3','vo_s06b_stranger_blunt.mp3','vo_s06b_stranger_sarcastic.mp3','vo_s06b_stranger_sincere.mp3',
    'vo_s07_mc_blunt.mp3','vo_s07_mc_flirty.mp3','vo_s07_mc_sarcastic.mp3','vo_s07_mc_sincere.mp3',
    'vo_s07_stranger_blunt.mp3','vo_s07_stranger_flirty_cold.mp3','vo_s07_stranger_flirty_warm.mp3',
    'vo_s07_stranger_sarcastic_cold.mp3','vo_s07_stranger_sarcastic_warm.mp3','vo_s07_stranger_sincere.mp3',
    'vo_s08a_mc_01.mp3','vo_s08a_mc_02.mp3','vo_s08a_mc_flirty.mp3','vo_s08a_stranger_01.mp3','vo_s08a_stranger_02.mp3',
    'vo_s08b_stranger_01.mp3',
    'vo_s08c_mc_blunt.mp3','vo_s08c_mc_sarcastic.mp3','vo_s08c_mc_sincere.mp3',
    'vo_s08c_stranger_blunt_cold.mp3','vo_s08c_stranger_blunt_warm.mp3',
    'vo_s08c_stranger_sarcastic_cold.mp3','vo_s08c_stranger_sarcastic_warm.mp3',
    'vo_s08c_stranger_sincere_cold.mp3','vo_s08c_stranger_sincere_warm.mp3'
  ]);

  const EARPHONE_SCENES = new Set(['S01','S02','S03','S04A','S04B','S04C','S05A','S05B','S06B']);

  function buildStandardS08() {
    return {
      id: 'S08',
      lines: [
        'Conductor: Wala na ba? Wala nang bababa?',
        "The bus finally approached {player}'s stop. {They} stood up and prepared to leave, looking back at {s_them} one last time."
      ],
      choices: [
        {
          tone: 'Sincere', minMomentum: 2, nextSceneId: 'ENDING', spoken: true,
          text: '[Sincere] "Dito na pala ako! Teka... ano nga pala IG mo?"',
          warm: '(Natawa nang mahina at kinuha ang phone.) "Sure! Follow mo na lang ako—ingat ka pauwi!" {S_they} waved warmly as you stepped off the bus.',
          cold: '"Ah... sige, ingat ka." You gave {s_them} a polite nod before stepping off the bus.',
          flag: 'exchangedInstagram'
        },
        {
          tone: 'Sarcastic', minMomentum: -5, nextSceneId: 'ENDING', spoken: true,
          text: '[Sarcastic] "Dito na ako. \'Wag ka sanang ma-late bukas, ha?"',
          warm: '(Napairap nang nakangiti.) "Mas nauna pa akong sumakay sa \'yo. Ingat na lang!" You smirked and headed toward the exit.',
          cold: '"Sige. Ingat." {S_they} answered briefly as you made your way toward the exit.'
        },
        {
          tone: 'Blunt', minMomentum: -5, nextSceneId: 'ENDING', spoken: true,
          text: '[Blunt] "Sige, mauna na ako. Ingat."',
          warm: '"Sige. Ingat din." You stepped away from the seat and headed toward the exit.',
          cold: '"Sige." You stepped away from the seat and made your way toward the exit.'
        },
        {
          tone: 'Continue', minMomentum: -5, nextSceneId: 'ENDING', spoken: false,
          text: '[Quiet] Give a silent nod and head for the exit.',
          warm: 'You stepped off the bus without another word and felt the cool air after the rain as the bus slowly moved away.',
          cold: 'You stepped off the bus without another word and felt the cool air after the rain as the bus slowly moved away.'
        }
      ]
    };
  }

  function buildBlockedS08() {
    return {
      id: 'S08',
      lines: [
        'Conductor: Wala na ba? Wala nang bababa?',
        "{S_they} didn't wait for you to stand up. {S_they} abruptly grabbed {s_their} bag and stood up first.",
        'Stranger: Excuse me. Dito na ako.',
        '{S_they} walked straight past you toward the exit without looking back.'
      ],
      choices: [
        { tone: 'Continue', minMomentum: -5, nextSceneId: 'ENDING', spoken: false, text: 'Continue...', warm: '', cold: '' }
      ],
      autoContinue: 'ENDING'
    };
  }

  function buildLoversS08() {
    return {
      id: 'S08',
      lines: [
        'Conductor: Wala na ba? Wala nang bababa?',
        'You: Wait—saan ka nga pala bababa?',
        'Stranger: Sa Lucena pa ako. Bakit?',
        'You: Hmm... may oras pa naman ako.'
      ],
      choices: [
        {
          tone: 'Flirty', minMomentum: -5, nextSceneId: 'ENDING', spoken: true, alwaysUnlocked: true,
          text: '[Flirty] "Sabay tayo?"',
          warm: '(Nagulat saglit, then smiled softly.) "Sige... sabay tayo." You stayed right there in your seat beside {s_them} as the bus continued toward Lucena.',
          cold: '(Nagulat saglit, then smiled softly.) "Sige... sabay tayo." You stayed right there in your seat beside {s_them} as the bus continued toward Lucena.',
          flag: 'rodeToLucena'
        }
      ]
    };
  }

  const SCENES = {
    S01: {
      id: 'S01',
      lines: [
        'It was a rainy afternoon. You stood under the bus stop shelter, watching the wet street as rain pattered onto the asphalt.',
        'You: Ayun, may bus na!',
        'You stepped inside and looked down the crowded aisle. Almost every seat was taken—until you spotted one last empty seat beside a stranger by the window wearing earphones.',
        'You: Excuse me, may nakaupo ba rito?',
        '{S_they} glanced briefly at the empty space beside {s_them}, gently shifted {s_their} bag onto {s_their} lap, and gave {player} a small nod as {they} settled into {their} seat.'
      ],
      choices: [{ tone: 'Continue', minMomentum: -5, nextSceneId: 'S02', spoken: false, text: 'Continue...', warm: '', cold: '' }],
      autoContinue: 'S02'
    },
    S02: {
      id: 'S02',
      lines: [
        'A few minutes passed as traffic built up. {S_they} adjusted one earphone and looked outside, not particularly interested in starting a conversation.',
        'You wondered whether you should say something or simply enjoy the quiet ride.'
      ],
      choices: [
        {
          tone: 'Sincere', minMomentum: -5, nextSceneId: 'S03', spoken: true,
          text: '[Sincere] "Ang traffic ngayon, no? Mukhang matatagalan pa tayo rito."',
          warm: '"Oo nga eh." {S_they} glanced briefly at you before looking outside again. "Sana nga bumilis na. Medyo mahaba pa yata ang biyahe."',
          cold: '"Oo nga eh." {S_they} gave a brief, polite glance before returning {s_their} attention to the window.'
        },
        {
          tone: 'Sarcastic', minMomentum: -5, nextSceneId: 'S03', spoken: true,
          text: '[Sarcastic] "Parang mas mabilis pa yata kung nilakad lang natin \'to."',
          warm: '(Napatingin sa iyo and smiled slightly.) "Haha, baka nga. Ang bagal talaga ng usad."',
          cold: '(Napatingin sa iyo and smiled awkwardly.) "Ah... okay?" {S_they} gave a brief look before turning back to the window.'
        },
        {
          tone: 'Blunt', minMomentum: -5, nextSceneId: 'S03', spoken: true,
          text: '[Blunt] "Matatagalan pa tayo nito."',
          warm: '{S_they} nodded slightly, seemingly agreeing with your observation, before looking back down at {s_their} phone.',
          cold: '"..." ({S_they} glanced at you briefly, then looked right back down at {s_their} phone.)'
        },
        {
          tone: 'Continue', minMomentum: -5, nextSceneId: 'S03', spoken: false,
          text: '[Quiet] Stay silent and look outside.',
          warm: 'You decided not to say anything. Instead, you looked outside as the sound of the bus engine and the rain against the windows filled the silence.',
          cold: 'You decided not to say anything. Instead, you looked outside as the sound of the bus engine and the rain against the windows filled the silence.'
        }
      ]
    },
    S03: {
      id: 'S03',
      lines: [
        '....',
        'A vehicle suddenly stopped in front of the bus. The driver slammed on the brakes! {S_they} lurched forward and lightly hit {s_their} head on the seat in front.',
        "Stranger: Aray! Grabe naman 'yon!",
        '{S_they} immediately held {s_their} head and frowned. You noticed what happened and wondered how you should react.'
      ],
      choices: [
        {
          tone: 'Sincere', minMomentum: -5, nextSceneId: 'S04A', spoken: true,
          text: '[Sincere] "Okay ka lang? Nasaktan ka ba? Baka nahihilo ka?"',
          warm: '"Oo, okay lang naman. Hindi naman masyadong masakit. Salamat." {S_they} gave you a small nod before adjusting {s_their} position.',
          cold: '"Oo, okay lang. Salamat." {S_they} gave a small nod and adjusted {s_their} seat.'
        },
        {
          tone: 'Sarcastic', minMomentum: -5, nextSceneId: 'S04B', spoken: true,
          text: '[Sarcastic] "Aray mo! Si kuya driver talaga, may pa-headbang experience pa."',
          warm: '(Napatingin sa iyo at bahagyang natawa.) "Grabe ka naman! Pero ang lakas nga ng preno."',
          cold: '(Napatingin sa iyo.) "Luh, grabe ka naman. Masakit kaya." {S_they} did not seem particularly amused.'
        },
        {
          tone: 'Blunt', minMomentum: -5, nextSceneId: 'S04C', spoken: true,
          text: '[Blunt] "Uy, Ingat."',
          warm: '"Oo nga. Hindi ko naman kasi inasahan." {S_they} adjusted {s_their} seat and held onto the side of it.',
          cold: '"Oo nga. Hindi ko naman kasi inasahan." {S_they} adjusted {s_their} seat and kept a quiet distance.'
        },
        {
          tone: 'Continue', minMomentum: -5, nextSceneId: 'S04C', spoken: false,
          text: '[Quiet] Say nothing and let {s_them} recover.',
          warm: 'You noticed that {s_they} had hit {s_their} head, but you decided not to say anything. {S_they} slowly sat back up and looked outside again.',
          cold: 'You noticed that {s_they} had hit {s_their} head, but you decided not to say anything. {S_they} slowly sat back up and looked outside again.'
        }
      ]
    },
    S04A: {
      id: 'S04A',
      lines: [
        'The bus continued moving. {S_they} now held onto the seat in front whenever the bus slowed down. A few moments later, {s_they} glanced briefly in your direction.',
        'Stranger: Buti na lang hindi naman malakas. Thank you ulit.'
      ],
      choices: [{ tone: 'Continue', minMomentum: -5, nextSceneId: 'S04_DONE', spoken: false, text: 'Continue...', warm: '', cold: '' }],
      autoContinue: 'S04_DONE'
    },
    S04B: {
      id: 'S04B',
      lines: [
        'The bus continued moving. After the sudden incident, the atmosphere settled again as {s_they} held onto the seat in front.',
        "Stranger: Sana next time hindi na gano'n kalakas 'yung preno."
      ],
      choices: [{ tone: 'Continue', minMomentum: -5, nextSceneId: 'S04_DONE', spoken: false, text: 'Continue...', warm: '', cold: '' }],
      autoContinue: 'S04_DONE'
    },
    S04C: {
      id: 'S04C',
      lines: [
        'The bus continued moving in quiet tension. {S_they} held onto the seat in front whenever the bus slowed down and returned {s_their} attention to the rainy window.'
      ],
      choices: [{ tone: 'Continue', minMomentum: -5, nextSceneId: 'S04_DONE', spoken: false, text: 'Continue...', warm: '', cold: '' }],
      autoContinue: 'S04_DONE'
    },
    S05A: {
      id: 'S05A',
      lines: [
        'A few minutes later, traffic started to ease. {S_they} put {s_their} phone down, no longer as occupied as before. You took the chance to introduce yourself.',
        'You: By the way, ano pala pangalan mo?',
        'Stranger: Oh, {seatmate}. Nice to meet you!',
        '{S_they} gave {player} a small, polite smile before checking the road signs outside, leaving {them} wondering what to ask next.'
      ],
      choices: [
        {
          tone: 'Sincere', minMomentum: -5, nextSceneId: 'S06A', spoken: true,
          text: '[Sincere] "Madalas ka bang sumakay sa bus na \'to?"',
          warm: 'Oo, minsan. Usually kapag may kailangan akong puntahan. Medyo familiar na rin ako sa route.',
          cold: 'Oo, minsan kapag may kailangan akong puntahan.'
        },
        {
          tone: 'Sarcastic', minMomentum: -5, nextSceneId: 'S06A', spoken: true,
          text: '[Sarcastic] "Mukhang kabisado mo na yata lahat ng lubak dito."',
          warm: '(Bahagyang napangiti.) "Hindi naman lahat. Pero may mga part talaga na ramdam mo—lalo na kapag biglang preno."',
          cold: 'Hindi naman. Sanay lang sa daan.'
        },
        {
          tone: 'Blunt', minMomentum: -5, nextSceneId: 'S06A', spoken: true,
          text: '[Blunt] "Malayo pa ba \'yung bababaan mo?"',
          warm: 'Medyo malayo pa. Ikaw, ilang stops ka pa?',
          cold: 'Medyo malayo pa.'
        },
        {
          tone: 'Continue', minMomentum: -5, nextSceneId: 'S06A', spoken: false,
          text: '[Quiet] Let the conversation rest and watch the streets pass.',
          warm: 'You decided to let the conversation rest. You looked outside as the bus passed through familiar streets while {s_they} returned to {s_their} phone.',
          cold: 'You decided to let the conversation rest. You looked outside as the bus passed through familiar streets while {s_they} returned to {s_their} phone.'
        },
        {
          tone: 'Flirty', minMomentum: 2, nextSceneId: 'S06A', spoken: true,
          text: '[Flirty] "At least hindi boring \'yung biyahe ngayon—may nakakausap ako."',
          warm: '(Bahagyang nagulat.) "Hala, grabe ka naman... haha." {S_they} looked away, a small smile appearing before turning back to the window.',
          cold: '(Bahagyang nagulat.) "Ah... okay." {S_they} looked away quietly.'
        }
      ]
    },
    S05B: {
      id: 'S05B',
      lines: [
        'A few minutes later, traffic started to ease, but the quiet wall between you remained. Neither of you brought up names.',
        '{S_they} kept {s_their} earphones in, occasionally glancing at the road signs outside. You wondered whether to break the ice or let the silence stay.'
      ],
      choices: [
        {
          tone: 'Sincere', minMomentum: -5, nextSceneId: 'S06B', spoken: true,
          text: '[Sincere] "Madalas ka bang sumakay sa bus na \'to?"',
          warm: 'Okay lang. Oo, minsan kapag may kailangan akong puntahan.',
          cold: 'Ah, okay lang. Minsan lang kapag kailangan.'
        },
        {
          tone: 'Sarcastic', minMomentum: -5, nextSceneId: 'S06B', spoken: true,
          text: '[Sarcastic] "Mukhang kabisado mo na yata lahat ng lubak dito."',
          warm: '(Bahagyang napangiti.) "Hindi naman lahat. Pero ramdam mo talaga kapag biglang preno."',
          cold: '"Hindi naman." {S_they} glanced away without much reaction.'
        },
        {
          tone: 'Blunt', minMomentum: -5, nextSceneId: 'S06B', spoken: true,
          text: '[Blunt] "Malayo pa ba bababaan mo?"',
          warm: 'Medyo malayo pa.',
          cold: '"Medyo malayo pa." {S_they} turned right back toward the window.'
        },
        {
          tone: 'Continue', minMomentum: -5, nextSceneId: 'S06B', spoken: false,
          text: '[Quiet] Say nothing and let the quiet ride continue.',
          warm: 'You decided not to force small talk. You looked outside at the familiar streets while {s_they} stayed focused on {s_their} phone.',
          cold: 'You decided not to force small talk. You looked outside at the familiar streets while {s_they} stayed focused on {s_their} phone.'
        }
      ]
    },
    S06A: {
      id: 'S06A',
      lines: [
        'The bus moved along as a few passengers got off. {S_they} seemed more familiar with your presence now and removed one earphone before glancing at you.',
        'Stranger: Ikaw ba, madalas ka rin sumakay dito?'
      ],
      choices: [
        {
          tone: 'Sincere', minMomentum: -5, nextSceneId: 'S07', spoken: true,
          text: '[Sincere] "Oo, minsan. Mas convenient din kasi kaysa maghanap pa ng ibang masasakyan."',
          warm: 'Ah, oo nga. Mas madali rin kapag familiar ka na sa route.',
          cold: 'Ah, totoo naman.'
        },
        {
          tone: 'Sarcastic', minMomentum: -5, nextSceneId: 'S07', spoken: true,
          text: '[Sarcastic] "Oo, parang regular customer na nga ako rito, eh. Kulang na lang may loyalty card."',
          warm: '(Bahagyang natawa.) "Baka next time may free ride ka na."',
          cold: 'Haha, siguro nga.'
        },
        {
          tone: 'Blunt', minMomentum: -5, nextSceneId: 'S07', spoken: true,
          text: '[Blunt] "Oo. Mas convenient kasi."',
          warm: 'Ah, sabagay. Mas okay nga \'yon.',
          cold: 'Ah, okay.'
        },
        {
          tone: 'Continue', minMomentum: -5, nextSceneId: 'S07', spoken: false,
          text: '[Quiet] Simply nod and look outside.',
          warm: 'You simply nodded and looked outside. {S_they} did not force the conversation to continue and returned {s_their} attention to the road.',
          cold: 'You simply nodded and looked outside. {S_they} did not force the conversation to continue and returned {s_their} attention to the road.'
        },
        {
          tone: 'Flirty', minMomentum: 2, nextSceneId: 'S07', spoken: true,
          text: '[Flirty] "Oo nga, pero mas naging interesting naman \'yung biyahe ngayon."',
          warm: '(Napatingin sa iyo.) "Ah... gano\'n ba?" {S_they} gave a small smile before looking away.',
          cold: '(Napatingin sa iyo.) "Ah... okay." {S_they} glanced away.'
        }
      ]
    },
    S06B: {
      id: 'S06B',
      lines: [
        'The bus continued moving, but the conversation had become less frequent. {S_they} looked outside, occasionally checking {s_their} phone.',
        'You: Okay ka lang? Hindi ba ako nakakaistorbo?',
        'Stranger: Ah, okay lang naman. Sanay lang talaga akong tahimik kapag nasa biyahe.'
      ],
      choices: [
        {
          tone: 'Sincere', minMomentum: -5, nextSceneId: 'S07', spoken: true,
          text: '[Sincere] "Gets ko naman. Okay lang din sa akin kahit tahimik lang."',
          warm: 'Thank you. Mas gusto ko rin minsan \'yung tahimik lang.',
          cold: 'Thank you. Mas gusto ko rin minsan \'yung tahimik lang.'
        },
        {
          tone: 'Sarcastic', minMomentum: -5, nextSceneId: 'S07', spoken: true,
          text: '[Sarcastic] "Akala ko naman bawal na akong magsalita."',
          warm: 'Hindi naman. Hindi lang talaga ako palasalita.',
          cold: '"Hindi naman. Hindi lang talaga ako palasalita." {S_they} answered without much expression and looked outside again.'
        },
        {
          tone: 'Blunt', minMomentum: -5, nextSceneId: 'S07', spoken: true,
          text: '[Blunt] "Ah, okay. Hindi na lang ako magsasalita."',
          warm: '"Ah... okay." {S_they} gave a small nod.',
          cold: '"Ah... okay." {S_they} gave a small nod. The conversation stopped there.'
        },
        {
          tone: 'Continue', minMomentum: -5, nextSceneId: 'S07', spoken: false,
          text: '[Quiet] Respect the silence and watch the passing scenery.',
          warm: 'You decided to respect the silence and focused on the passing scenery. {S_they} seemed comfortable continuing the ride without further conversation.',
          cold: 'You decided to respect the silence and focused on the passing scenery. {S_they} seemed comfortable continuing the ride without further conversation.'
        }
      ]
    },
    S07: {
      id: 'S07',
      lines: [
        'Time passed as the bus neared San Juan. The conductor stepped up the aisle, tapping his ticket puncher against the rail.',
        'Conductor: San Juan! San Juan na tayo—mga bababa sa San Juan, maghanda na!',
        'The conductor moved further down the aisle. {S_they} glanced out the window as you realized you might not have another opportunity to speak before getting off.'
      ],
      choices: [
        {
          tone: 'Sincere', minMomentum: -5, nextSceneId: 'S08', spoken: true,
          text: '[Sincere] "Mukhang malapit na tayo sa San Juan. Ingat ka pauwi."',
          warm: 'Ikaw rin. Ingat.',
          cold: 'Ikaw rin. Ingat.'
        },
        {
          tone: 'Sarcastic', minMomentum: -5, nextSceneId: 'S08', spoken: true,
          text: '[Sarcastic] "Mukhang dito na matatapos \'yung biyahe natin."',
          warm: '(Bahagyang napangiti.) "Oo nga. Buti naman nakarating din."',
          cold: 'Oo nga. Buti naman nakarating din.'
        },
        {
          tone: 'Blunt', minMomentum: -5, nextSceneId: 'S08', spoken: true,
          text: '[Blunt] "San Juan na pala. Malapit na akong bumaba."',
          warm: 'Ah, sige. Ingat.',
          cold: 'Ah, sige. Ingat.'
        },
        {
          tone: 'Continue', minMomentum: -5, nextSceneId: 'S08', spoken: false,
          text: '[Quiet] Say nothing and prepare your things.',
          warm: 'You decided not to say anything else. You simply prepared your things and waited for your stop.',
          cold: 'You decided not to say anything else. You simply prepared your things and waited for your stop.'
        },
        {
          tone: 'Flirty', minMomentum: 2, nextSceneId: 'S08', spoken: true,
          text: '[Flirty] "Sayang naman, bitin \'yung kwentuhan natin."',
          warm: '(Napatingin sa iyo.) "Uhmm..." {S_they} looked away for a moment, seemingly thinking about what to say next.',
          cold: '(Napatingin sa iyo.) "Ah... sige." {S_they} looked away quietly.'
        }
      ]
    },
    S08: buildStandardS08()
  };

  const OUTCOMES = [
    {
      id: 'BLOCKED',
      title: '🚫 Blocked',
      description: 'The conversation grew increasingly uncomfortable, and they stopped trying to engage. "Excuse me. Dito na ako." Sometimes, knowing when to stop is just as important as knowing when to speak.',
      rule: 'Rule: Annoyance >= 32 (Stranger walks out in S08)',
      cg: '/assets/CG/cg_ending_blocked.webp',
      badge: '/assets/ui/endings/badge_ending_blocked.webp',
      bgm: '/assets/AUDIO/bgm_ending_blocked.mp3',
      coldTone: true,
      chime: false,
      matches: (s) => s.strangerWalkedOut && s.annoyance >= 32
    },
    {
      id: 'LOVERS',
      title: '💕 Lovers',
      description: 'What started as an ordinary rainy bus ride turned into something unexpected. Instead of stepping off alone, you asked "Sabay tayo?" and stayed seated beside them toward Lucena.',
      rule: 'Rule: Trust >= 58, Attraction >= 40, Annoyance < 24 + "Sabay tayo?"',
      cg: '/assets/CG/cg_ending_lovers.webp',
      badge: '/assets/ui/endings/badge_ending_lovers.webp',
      bgm: '/assets/AUDIO/bgm_ending_lovers.mp3',
      bgmFadeInMs: 2500,
      coldTone: false,
      chime: true,
      matches: (s) => s.rodeToLucena && s.trust >= 58 && s.attraction >= 40 && s.annoyance < 24
    },
    {
      id: 'BEST_FRIENDS',
      title: '🤝 Best Friends',
      description: 'Although the conversation began awkwardly, you found genuine common ground and swapped Instagrams before hopping off. "Follow mo na lang ako—ingat ka pauwi!"',
      rule: 'Rule: Trust >= 60, Respect >= 48, Annoyance < 24 + Asked for IG',
      cg: '/assets/CG/cg_ending_bestfriend.webp',
      badge: '/assets/ui/endings/badge_ending_bestfriend.webp',
      bgm: '/assets/AUDIO/bgm_ending_bestfriend.mp3',
      coldTone: false,
      chime: false,
      matches: (s) => s.exchangedInstagram && s.trust >= 60 && s.respect >= 48 && s.annoyance < 24
    },
    {
      id: 'RIVALS',
      title: '⚡ Rivals',
      description: 'Your ride was filled with teasing remarks, disagreements, and sharp banter—neither of you willing to back down. "At least hindi boring ang biyahe... Whatever."',
      rule: 'Rule: Respect >= 50, Annoyance >= 22, Trust < 50',
      cg: '/assets/CG/cg_ending_rivals.webp',
      badge: '/assets/ui/endings/badge_ending_rivals.webp',
      bgm: '/assets/AUDIO/bgm_ending_rivals.mp3',
      coldTone: false,
      chime: false,
      matches: (s) => s.respect >= 50 && s.annoyance >= 22 && s.trust < 50
    },
    {
      id: 'ACQUAINTANCES',
      title: '🚏 Just Strangers',
      description: 'You exchanged a polite goodbye before going your separate ways—no numbers exchanged, just a brief, ordinary ride. "Ingat!" Sometimes, not every stranger becomes someone you know.',
      rule: 'Rule: Default / Fallback',
      cg: '/assets/CG/cg_ending_strangers.webp',
      badge: '/assets/ui/endings/badge_ending_strangers.webp',
      bgm: '/assets/AUDIO/bgm_ending_strangers.mp3',
      coldTone: false,
      chime: false,
      matches: () => true
    }
  ];

  function withEarphones(cue, sceneId) {
    if (!EARPHONE_SCENES.has(sceneId) || !cue.femMood || cue.femMood === 'phone_looking' || cue.femMood.endsWith('_earphones')) {
      return cue;
    }
    return { ...cue, femMood: cue.femMood + '_earphones' };
  }

  function getSceneBeatCue(sceneId, beatIndex, momentumVal, s08Variant) {
    const m = momentumVal || 0;
    let cue;
    switch (sceneId) {
      case 'S01':
        if (beatIndex === 0) cue = { cg: CG.BUS_STOP_WAIT, wide: true, angle: 'TWO_SEAT', maleMood: 'deadpan', femMood: 'neutral', showMale: false, showFem: false };
        else if (beatIndex === 1) cue = { cg: CG.BUS_STOP_WAIT1, wide: true, angle: 'FOCUS_LEFT', maleMood: 'surprised', femMood: 'neutral', showMale: false, showFem: false, fx: 'BUS_HEADLIGHT_ARRIVAL' };
        else if (beatIndex === 2) cue = { cg: CG.BOARDING, wide: true, angle: 'WIDE', maleMood: 'neutral', femMood: 'neutral', showMale: false, showFem: false, fx: 'TRAFFIC_SWAY' };
        else if (beatIndex === 3) cue = { cg: CG.ASK_SEAT, wide: false, angle: 'FOCUS_RIGHT', maleMood: 'neutral', femMood: 'neutral', showMale: false, showFem: true };
        else cue = { cg: CG.ASK_SEAT, wide: false, angle: 'FOCUS_RIGHT', maleMood: 'neutral', femMood: 'shy', showMale: false, showFem: true };
        break;
      case 'S02':
        if (beatIndex === 0) cue = { cg: CG.TRAFFIC_WINDOW, wide: false, angle: 'WINDOW_PAN', maleMood: 'neutral', femMood: 'phone_looking', showMale: true, showFem: true, fx: 'TRAFFIC_SWAY' };
        else cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'awkward', femMood: 'phone_looking', showMale: true, showFem: true };
        break;
      case 'S03':
        if (beatIndex === 0) {
          cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'neutral', femMood: 'neutral', showMale: true, showFem: true };
        } else {
          const first = beatIndex === 1;
          const bump = beatIndex === 2;
          cue = {
            cg: CG.SUDDEN_BRAKE, wide: false,
            angle: bump ? 'FOCUS_RIGHT' : (first ? 'DRAMATIC_ZOOM' : 'TWO_SEAT'),
            maleMood: first ? 'surprised' : 'awkward',
            femMood: first ? 'surprised' : 'wince',
            showMale: true, showFem: true,
            fx: first ? 'BRAKE_JOLT' : null,
            playBrake: first, playHeadThud: bump
          };
        }
        break;
      case 'S04A':
        cue = { cg: null, wide: false, angle: beatIndex === 1 ? 'FOCUS_RIGHT' : 'TWO_SEAT', maleMood: 'relieved_smile', femMood: beatIndex === 0 ? 'shy' : 'warm_smile', showMale: true, showFem: true, fx: beatIndex === 0 ? 'WARM_LEAN' : null };
        break;
      case 'S04B': {
        const w = m >= 0;
        cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: w ? 'relieved_smile' : 'awkward', femMood: w ? 'warm_smile' : 'annoyed', showMale: true, showFem: true, fx: beatIndex === 0 ? (w ? 'GENTLE_NOD' : 'AWKWARD_SLUMP') : null };
        break;
      }
      case 'S04C':
        cue = { cg: CG.QUIET_WINDOW, wide: false, angle: 'WINDOW_PAN', maleMood: 'deadpan', femMood: 'annoyed', showMale: true, showFem: true, fx: 'AWKWARD_SLUMP' };
        break;
      case 'S05A':
        if (beatIndex === 0) cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'neutral', femMood: 'neutral', showMale: true, showFem: true, fx: 'TRAFFIC_SWAY', playPhone: true };
        else if (beatIndex === 1) cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'sincere', femMood: 'neutral', showMale: true, showFem: true, fx: 'WARM_LEAN' };
        else if (beatIndex === 2) cue = { cg: null, wide: false, angle: 'FOCUS_RIGHT', maleMood: 'sincere', femMood: 'warm_smile', showMale: true, showFem: true, fx: 'GENTLE_NOD' };
        else cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'relieved_smile', femMood: 'warm_smile', showMale: true, showFem: true };
        break;
      case 'S05B':
        if (beatIndex === 0) cue = { cg: CG.QUIET_WINDOW, wide: false, angle: 'WINDOW_PAN', maleMood: 'awkward', femMood: 'phone_looking', showMale: true, showFem: true, fx: 'QUIET_LOOK_AWAY' };
        else cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'awkward', femMood: 'phone_looking', showMale: true, showFem: true };
        break;
      case 'S06A':
        cue = { cg: CG.WARM_SMILE, wide: false, angle: 'FOCUS_RIGHT', maleMood: 'sincere', femMood: 'warm_smile', showMale: true, showFem: true, fx: beatIndex === 0 ? 'WARM_LEAN' : null };
        break;
      case 'S06B':
        if (beatIndex === 0) cue = { cg: CG.QUIET_WINDOW, wide: false, angle: 'WINDOW_PAN', maleMood: 'awkward', femMood: 'phone_looking', showMale: true, showFem: true, fx: 'AWKWARD_SLUMP' };
        else if (beatIndex === 1) cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'awkward', femMood: 'phone_looking', showMale: true, showFem: true };
        else cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'awkward', femMood: 'neutral', showMale: true, showFem: true, fx: 'GENTLE_NOD' };
        break;
      case 'S07':
        cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: m >= 2 ? 'relieved_smile' : 'neutral', femMood: m >= 2 ? 'warm_smile' : 'surprised', showMale: true, showFem: true, showConductor: beatIndex === 0 || beatIndex === 1 };
        break;
      case 'S08': {
        const v = s08Variant || 'STANDARD';
        if (v === 'LOVERS') {
          if (beatIndex === 0) cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'neutral', femMood: 'neutral', showMale: true, showFem: true, showConductor: true };
          else if (beatIndex === 1) cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'sincere', femMood: 'neutral', showMale: true, showFem: true };
          else if (beatIndex === 2) cue = { cg: null, wide: false, angle: 'FOCUS_RIGHT', maleMood: 'sincere', femMood: 'warm_smile', showMale: true, showFem: true, fx: 'GENTLE_NOD' };
          else cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'flustered', femMood: 'warm_smile', showMale: true, showFem: true, fx: 'WARM_LEAN' };
        } else if (v === 'BLOCKED') {
          if (beatIndex === 0) cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'awkward', femMood: 'annoyed', showMale: true, showFem: true, showConductor: true };
          else if (beatIndex === 1) cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'surprised', femMood: 'annoyed', showMale: true, showFem: true, fx: 'AWKWARD_SLUMP' };
          else if (beatIndex === 2) cue = { cg: null, wide: false, angle: 'FOCUS_RIGHT', maleMood: 'awkward', femMood: 'annoyed', showMale: true, showFem: true };
          else cue = { cg: CG.QUIET_WINDOW, wide: false, angle: 'WINDOW_PAN', maleMood: 'deadpan', femMood: 'annoyed', showMale: true, showFem: false };
        } else {
          const mm = m >= 0 ? 'sincere' : 'neutral';
          const fm = m >= 0 ? 'shy' : 'neutral';
          cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: mm, femMood: fm, showMale: true, showFem: true, showConductor: beatIndex === 0 };
        }
        break;
      }
      default:
        cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'neutral', femMood: 'neutral', showMale: true, showFem: true };
    }
    return withEarphones(cue, sceneId);
  }

  function getChoiceSpeakCue(choice, sceneId) {
    switch (choice.tone) {
      case 'Flirty':
      case 'Sarcastic':
        return { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'smirk', femMood: null, showMale: true, showFem: true };
      case 'Sincere':
        return { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: choice.text.includes('Okay ka lang') ? 'concerned' : 'sincere', femMood: null, showMale: true, showFem: true };
      case 'Blunt':
        return { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'deadpan', femMood: null, showMale: true, showFem: true };
      default:
        return withEarphones({ cg: CG.QUIET_WINDOW, wide: false, angle: 'WINDOW_PAN', maleMood: 'deadpan', femMood: 'neutral', showMale: true, showFem: true }, sceneId);
    }
  }

  function getChoiceReactionCue(choice, reaction, momentumVal, sceneId) {
    const isWarm = momentumVal >= 0;
    const isHigh = momentumVal >= 2;
    const lower = (reaction || '').toLowerCase();
    let cue;
    switch (choice.tone) {
      case 'Flirty':
        if (isHigh || lower.includes('nagulat') || lower.includes('smile') || lower.includes('sure') || lower.includes('uhmm') || lower.includes('sabay tayo')) {
          const phone = lower.includes('sure') || lower.includes('okay lang') || lower.includes('sabay tayo');
          cue = { cg: null, wide: false, angle: 'FOCUS_RIGHT', maleMood: 'flustered', femMood: 'flustered', showMale: true, showFem: true, fx: 'PLAYFUL_HOP', playPhone: phone };
        } else {
          cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'surprised', femMood: 'surprised', showMale: true, showFem: true };
        }
        break;
      case 'Sincere':
        if (choice.text.includes('traffic ngayon')) {
          cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'sincere', femMood: 'neutral_talking', showMale: true, showFem: true, fx: 'GENTLE_NOD' };
        } else if (choice.text.includes('Okay ka lang')) {
          cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'concerned', femMood: 'wincing_talking', showMale: true, showFem: true, fx: 'GENTLE_NOD' };
        } else if (isWarm) {
          const ig = lower.includes('follow mo') || lower.includes('waved warmly');
          const extra = ig || lower.includes('smile') || lower.includes('thank you') || lower.includes('salamat') || lower.includes('napangiti') || lower.includes('oo nga');
          cue = { cg: null, wide: false, angle: extra ? 'FOCUS_RIGHT' : 'TWO_SEAT', maleMood: extra ? 'relieved_smile' : 'sincere', femMood: extra ? 'warm_smile' : 'shy', showMale: true, showFem: true, fx: 'GENTLE_NOD', playPhone: ig };
        } else {
          cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'sincere', femMood: 'shy', showMale: true, showFem: true, fx: 'GENTLE_NOD' };
        }
        break;
      case 'Sarcastic':
        if (isHigh || lower.includes('natawa') || lower.includes('napangiti') || lower.includes('haha') || lower.includes('laugh') || lower.includes('smirk')) {
          cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'laughing', femMood: 'laughing', showMale: true, showFem: true, fx: 'PLAYFUL_HOP' };
        } else {
          cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'awkward', femMood: 'annoyed', showMale: true, showFem: true, fx: 'AWKWARD_SLUMP' };
        }
        break;
      case 'Blunt':
        cue = { cg: null, wide: false, angle: 'TWO_SEAT', maleMood: 'deadpan', femMood: 'annoyed', showMale: true, showFem: true, fx: 'AWKWARD_SLUMP' };
        break;
      default:
        cue = { cg: CG.QUIET_WINDOW, wide: false, angle: 'WINDOW_PAN', maleMood: 'deadpan', femMood: 'neutral', showMale: true, showFem: true };
    }
    return withEarphones(cue, sceneId);
  }

  function voUrl(fileName) {
    return EXISTING_VO.has(fileName) ? '/assets/AUDIO/vo/' + fileName : null;
  }

  function voSceneKey(sceneId, s08Variant) {
    if (sceneId === 'S08') {
      if (s08Variant === 'LOVERS') return 's08a';
      if (s08Variant === 'BLOCKED') return 's08b';
      return 's08c';
    }
    return sceneId.toLowerCase();
  }

  function resolveSceneVoice(sceneId, beatIndex, s08Variant) {
    switch (sceneId) {
      case 'S01': return beatIndex === 1 ? voUrl('vo_s01_mc_01.mp3') : (beatIndex === 3 ? voUrl('vo_s01_mc_02.mp3') : null);
      case 'S03': return beatIndex === 2 ? voUrl('vo_s03_stranger_01.mp3') : null;
      case 'S04A': return beatIndex === 1 ? voUrl('vo_s04a_stranger_01.mp3') : null;
      case 'S04B': return beatIndex === 1 ? voUrl('vo_s04b_stranger_01.mp3') : null;
      case 'S05A': return beatIndex === 1 ? voUrl('vo_s05a_mc_intro.mp3') : (beatIndex === 2 ? voUrl('vo_s05a_stranger_intro.mp3') : null);
      case 'S06A': return beatIndex === 1 ? voUrl('vo_s06a_stranger_01.mp3') : null;
      case 'S06B': return beatIndex === 1 ? voUrl('vo_s06b_mc_01.mp3') : (beatIndex === 2 ? voUrl('vo_s06b_stranger_01.mp3') : null);
      case 'S08':
        if (s08Variant === 'LOVERS') {
          if (beatIndex === 1) return voUrl('vo_s08a_mc_01.mp3');
          if (beatIndex === 2) return voUrl('vo_s08a_stranger_01.mp3');
          if (beatIndex === 3) return voUrl('vo_s08a_mc_02.mp3');
        } else if (s08Variant === 'BLOCKED') {
          if (beatIndex === 2) return voUrl('vo_s08b_stranger_01.mp3');
        }
        return null;
      default: return null;
    }
  }

  function resolveChoiceSpeakVoice(sceneId, s08Variant, choice) {
    if (!choice || !choice.spoken) return null;
    return voUrl(`vo_${voSceneKey(sceneId, s08Variant)}_mc_${choice.tone.toLowerCase()}.mp3`);
  }

  function resolveChoiceReactionVoice(sceneId, s08Variant, choice, momentumVal, partIndex = 0) {
    if (!choice || !choice.spoken) return null;
    if (sceneId === 'S08' && s08Variant === 'LOVERS') {
      return partIndex === 0 ? voUrl('vo_s08a_stranger_02.mp3') : null;
    }
    const key = voSceneKey(sceneId, s08Variant);
    const tone = choice.tone.toLowerCase();
    const warmth = momentumVal >= 0 ? 'warm' : 'cold';
    const suffix = partIndex > 0 ? `_${partIndex + 1}` : '';
    return voUrl(`vo_${key}_stranger_${tone}_${warmth}${suffix}.mp3`)
      || voUrl(`vo_${key}_stranger_${tone}${suffix}.mp3`);
  }

  return {
    PRONOUNS, BGM, SFX, BG, CG, MALE_SPRITES, FEM_SPRITES,
    SCENES, OUTCOMES,
    buildStandardS08, buildBlockedS08, buildLoversS08,
    getSceneBeatCue, getChoiceSpeakCue, getChoiceReactionCue,
    resolveSceneVoice, resolveChoiceSpeakVoice, resolveChoiceReactionVoice
  };
})();
