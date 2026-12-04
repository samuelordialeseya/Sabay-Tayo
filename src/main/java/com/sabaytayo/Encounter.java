package com.sabaytayo;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

// Assembles and manages the 12-scene dialogue graph for the bus encounter.
// Uses Option A (micro-beats inside scenes) and a Two-Lane Warm/Cold split & merge.
public class Encounter {

    // The scene graph: maps scene ID -> Scene object
    private final HashMap<String, Scene> scenes;

    // ID of the scene currently being shown to the player
    private String currentSceneId;

    // Tracks whether the game has ended (after the final choice in S08)
    private boolean gameOver;

    // Active S08 branch ("STANDARD", "LOVERS", or "BLOCKED")
    private String s08Variant = "STANDARD";

    // Builds the full scene graph and starts at Scene 1.
    public Encounter() {
        scenes = new HashMap<>();
        gameOver = false;
        buildSceneGraph();
        currentSceneId = "S01";
    }

    // Constructs all 12 scenes and adds them to the HashMap.
    private void buildSceneGraph() {

        // S01: The Empty Seat (Opening Scene - Bus stop wait -> boarding aisle -> asking to sit)
        Scene s01 = new Scene("S01");
        s01.addDialogueLine("It was a rainy afternoon. You stood under the bus stop shelter, watching the wet street as rain pattered onto the asphalt.");
        s01.addDialogueLine("You: Ayun, may bus na!");
        s01.addDialogueLine("You stepped inside and looked down the crowded aisle. Almost every seat was taken—until you spotted one last empty seat beside a stranger by the window wearing earphones.");
        s01.addDialogueLine("You: Excuse me, may nakaupo ba rito?");
        s01.addDialogueLine("{S_they} glanced briefly at the empty space beside {s_them}, gently shifted {s_their} bag onto {s_their} lap, and gave {player} a small nod as {they} settled into {their} seat.");
        s01.addChoice(new ContinueChoice("Continue...", "S02"));
        s01.setDefaultNextSceneId("S02");
        scenes.put("S01", s01);

        // S02: The Awkward Silence - Turn 1 (Player decides whether to initiate or stay quiet)
        Scene s02 = new Scene("S02");
        s02.addDialogueLine("A few minutes passed as traffic built up. {S_they} adjusted one earphone and looked outside, not particularly interested in starting a conversation.");
        s02.addDialogueLine("You wondered whether you should say something or simply enjoy the quiet ride.");
        s02.addChoice(new SincereChoice(
            "[Sincere] \"Ang traffic ngayon, no? Mukhang matatagalan pa tayo rito.\"",
            "S03",
            "\"Oo nga eh.\" {S_they} glanced briefly at you before looking outside again. \"Sana nga bumilis na. Medyo mahaba pa yata ang biyahe.\"",
            "\"Oo nga eh.\" {S_they} gave a brief, polite glance before returning {s_their} attention to the window."
        ));
        s02.addChoice(new SarcasticChoice(
            "[Sarcastic] \"Parang mas mabilis pa yata kung nilakad lang natin 'to.\"",
            "S03",
            "(Napatingin sa iyo and smiled slightly.) \"Haha, baka nga. Ang bagal talaga ng usad.\"",
            "(Napatingin sa iyo and smiled awkwardly.) \"Ah... okay?\" {S_they} gave a brief look before turning back to the window."
        ));
        s02.addChoice(new BluntChoice(
            "[Blunt] \"Matatagalan pa tayo nito.\"",
            "S03",
            "{S_they} nodded slightly, seemingly agreeing with your observation, before looking back down at {s_their} phone.",
            "\"...\" ({S_they} glanced at you briefly, then looked right back down at {s_their} phone.)"
        ));
        s02.addChoice(new ContinueChoice(
            "[Quiet] Stay silent and look outside.",
            "S03",
            "You decided not to say anything. Instead, you looked outside as the sound of the bus engine and the rain against the windows filled the silence."
        ));
        scenes.put("S02", s02);

        // S03: The Sudden Brake - Turn 2 (Branches to post-brake beats S04A, S04B, S04C)
        Scene s03 = new Scene("S03");
        s03.addDialogueLine("....");
        s03.addDialogueLine("A vehicle suddenly stopped in front of the bus. The driver slammed on the brakes! {S_they} lurched forward and lightly hit {s_their} head on the seat in front.");
        s03.addDialogueLine("Stranger: Aray! Grabe naman 'yon!");
        s03.addDialogueLine("{S_they} immediately held {s_their} head and frowned. You noticed what happened and wondered how you should react.");
        s03.addChoice(new SincereChoice(
            "[Sincere] \"Okay ka lang? Nasaktan ka ba? Baka nahihilo ka?\"",
            "S04A",
            "\"Oo, okay lang naman. Hindi naman masyadong masakit. Salamat.\" {S_they} gave you a small nod before adjusting {s_their} position.",
            "\"Oo, okay lang. Salamat.\" {S_they} gave a small nod and adjusted {s_their} seat."
        ));
        s03.addChoice(new SarcasticChoice(
            "[Sarcastic] \"Aray mo! Si kuya driver talaga, may pa-headbang experience pa.\"",
            "S04B",
            "(Napatingin sa iyo at bahagyang natawa.) \"Grabe ka naman! Pero ang lakas nga ng preno.\"",
            "(Napatingin sa iyo.) \"Luh, grabe ka naman. Masakit kaya.\" {S_they} did not seem particularly amused."
        ));
        s03.addChoice(new BluntChoice(
            "[Blunt] \"Uy, Ingat.\"",
            "S04C",
            "\"Oo nga. Hindi ko naman kasi inasahan.\" {S_they} adjusted {s_their} seat and held onto the side of it.",
            "\"Oo nga. Hindi ko naman kasi inasahan.\" {S_they} adjusted {s_their} seat and kept a quiet distance."
        ));
        s03.addChoice(new ContinueChoice(
            "[Quiet] Say nothing and let {s_them} recover.",
            "S04C",
            "You noticed that {s_they} had hit {s_their} head, but you decided not to say anything. {S_they} slowly sat back up and looked outside again."
        ));
        scenes.put("S03", s03);

        // S04A: After the Incident (Warm Sincere Beat -> triggers Momentum split S04_DONE)
        Scene s04a = new Scene("S04A");
        s04a.addDialogueLine("The bus continued moving. {S_they} now held onto the seat in front whenever the bus slowed down. A few moments later, {s_they} glanced briefly in your direction.");
        s04a.addDialogueLine("Stranger: Buti na lang hindi naman malakas. Thank you ulit.");
        s04a.addChoice(new ContinueChoice("Continue...", "S04_DONE"));
        s04a.setDefaultNextSceneId("S04_DONE");
        scenes.put("S04A", s04a);

        // S04B: After the Incident (Sarcastic Beat -> triggers Momentum split S04_DONE)
        Scene s04b = new Scene("S04B");
        s04b.addDialogueLine("The bus continued moving. After the sudden incident, the atmosphere settled again as {s_they} held onto the seat in front.");
        s04b.addDialogueLine("Stranger: Sana next time hindi na gano'n kalakas 'yung preno.");
        s04b.addChoice(new ContinueChoice("Continue...", "S04_DONE"));
        s04b.setDefaultNextSceneId("S04_DONE");
        scenes.put("S04B", s04b);

        // S04C: After the Incident (Blunt / Quiet Beat -> triggers Momentum split S04_DONE)
        Scene s04c = new Scene("S04C");
        s04c.addDialogueLine("The bus continued moving in quiet tension. {S_they} held onto the seat in front whenever the bus slowed down and returned {s_their} attention to the rainy window.");
        s04c.addChoice(new ContinueChoice("Continue...", "S04_DONE"));
        s04c.setDefaultNextSceneId("S04_DONE");
        scenes.put("S04C", s04c);

        // S05A: WARM LANE PART 1 (Lianne Sc 6 + Sc 7: Proper Introduction & Common Ground - Turn 3A)
        Scene s05a = new Scene("S05A");
        s05a.addDialogueLine("A few minutes later, traffic started to ease. {S_they} put {s_their} phone down, no longer as occupied as before. You took the chance to introduce yourself.");
        s05a.addDialogueLine("You: By the way, ano pala pangalan mo?");
        s05a.addDialogueLine("Stranger: Oh, {seatmate}. Nice to meet you!");
        s05a.addDialogueLine("{S_they} gave {player} a small, polite smile before checking the road signs outside, leaving {them} wondering what to ask next.");
        s05a.addChoice(new SincereChoice(
            "[Sincere] \"Madalas ka bang sumakay sa bus na 'to?\"",
            "S06A",
            "Oo, minsan. Usually kapag may kailangan akong puntahan. Medyo familiar na rin ako sa route.",
            "Oo, minsan kapag may kailangan akong puntahan."
        ));
        s05a.addChoice(new SarcasticChoice(
            "[Sarcastic] \"Mukhang kabisado mo na yata lahat ng lubak dito.\"",
            "S06A",
            "(Bahagyang napangiti.) \"Hindi naman lahat. Pero may mga part talaga na ramdam mo—lalo na kapag biglang preno.\"",
            "Hindi naman. Sanay lang sa daan."
        ));
        s05a.addChoice(new BluntChoice(
            "[Blunt] \"Malayo pa ba 'yung bababaan mo?\"",
            "S06A",
            "Medyo malayo pa. Ikaw, ilang stops ka pa?",
            "Medyo malayo pa."
        ));
        s05a.addChoice(new ContinueChoice(
            "[Quiet] Let the conversation rest and watch the streets pass.",
            "S06A",
            "You decided to let the conversation rest. You looked outside as the bus passed through familiar streets while {s_they} returned to {s_their} phone."
        ));
        s05a.addChoice(new FlirtyChoice(
            "[Flirty] \"At least hindi boring 'yung biyahe ngayon—may nakakausap ako.\"",
            "S06A",
            "(Bahagyang nagulat.) \"Hala, grabe ka naman... haha.\" {S_they} looked away, a small smile appearing before turning back to the window.",
            "(Bahagyang nagulat.) \"Ah... okay.\" {S_they} looked away quietly."
        ));
        scenes.put("S05A", s05a);

        // S05B: COLD LANE PART 1 (Tone-Consistent Cold Sc 6 + Sc 7: Unspoken Distance - Turn 3B)
        Scene s05b = new Scene("S05B");
        s05b.addDialogueLine("A few minutes later, traffic started to ease, but the quiet wall between you remained. Neither of you brought up names.");
        s05b.addDialogueLine("{S_they} kept {s_their} earphones in, occasionally glancing at the road signs outside. You wondered whether to break the ice or let the silence stay.");
        s05b.addChoice(new SincereChoice(
            "[Sincere] \"Madalas ka bang sumakay sa bus na 'to?\"",
            "S06B",
            "Okay lang. Oo, minsan kapag may kailangan akong puntahan.",
            "Ah, okay lang. Minsan lang kapag kailangan."
        ));
        s05b.addChoice(new SarcasticChoice(
            "[Sarcastic] \"Mukhang kabisado mo na yata lahat ng lubak dito.\"",
            "S06B",
            "(Bahagyang napangiti.) \"Hindi naman lahat. Pero ramdam mo talaga kapag biglang preno.\"",
            "\"Hindi naman.\" {S_they} glanced away without much reaction."
        ));
        s05b.addChoice(new BluntChoice(
            "[Blunt] \"Malayo pa ba bababaan mo?\"",
            "S06B",
            "Medyo malayo pa.",
            "\"Medyo malayo pa.\" {S_they} turned right back toward the window."
        ));
        s05b.addChoice(new ContinueChoice(
            "[Quiet] Say nothing and let the quiet ride continue.",
            "S06B",
            "You decided not to force small talk. You looked outside at the familiar streets while {s_they} stayed focused on {s_their} phone."
        ));
        scenes.put("S05B", s05b);

        // S06A: WARM LANE PART 2 (Lianne Sc 8 + Sc 9A: A Warmer Conversation - Turn 4A -> Merges to S07)
        Scene s06a = new Scene("S06A");
        s06a.addDialogueLine("The bus moved along as a few passengers got off. {S_they} seemed more familiar with your presence now and removed one earphone before glancing at you.");
        s06a.addDialogueLine("Stranger: Ikaw ba, madalas ka rin sumakay dito?");
        s06a.addChoice(new SincereChoice(
            "[Sincere] \"Oo, minsan. Mas convenient din kasi kaysa maghanap pa ng ibang masasakyan.\"",
            "S07",
            "Ah, oo nga. Mas madali rin kapag familiar ka na sa route.",
            "Ah, totoo naman."
        ));
        s06a.addChoice(new SarcasticChoice(
            "[Sarcastic] \"Oo, parang regular customer na nga ako rito, eh. Kulang na lang may loyalty card.\"",
            "S07",
            "(Bahagyang natawa.) \"Baka next time may free ride ka na.\"",
            "Haha, siguro nga."
        ));
        s06a.addChoice(new BluntChoice(
            "[Blunt] \"Oo. Mas convenient kasi.\"",
            "S07",
            "Ah, sabagay. Mas okay nga 'yon.",
            "Ah, okay."
        ));
        s06a.addChoice(new ContinueChoice(
            "[Quiet] Simply nod and look outside.",
            "S07",
            "You simply nodded and looked outside. {S_they} did not force the conversation to continue and returned {s_their} attention to the road."
        ));
        s06a.addChoice(new FlirtyChoice(
            "[Flirty] \"Oo nga, pero mas naging interesting naman 'yung biyahe ngayon.\"",
            "S07",
            "(Napatingin sa iyo.) \"Ah... gano'n ba?\" {S_they} gave a small smile before looking away.",
            "(Napatingin sa iyo.) \"Ah... okay.\" {S_they} glanced away."
        ));
        scenes.put("S06A", s06a);

        // S06B: COLD LANE PART 2 (Lianne Sc 8 + Sc 9B: A Still-Awkward Conversation - Turn 4B -> Merges to S07)
        Scene s06b = new Scene("S06B");
        s06b.addDialogueLine("The bus continued moving, but the conversation had become less frequent. {S_they} looked outside, occasionally checking {s_their} phone.");
        s06b.addDialogueLine("You: Okay ka lang? Hindi ba ako nakakaistorbo?");
        s06b.addDialogueLine("Stranger: Ah, okay lang naman. Sanay lang talaga akong tahimik kapag nasa biyahe.");
        s06b.addChoice(new SincereChoice(
            "[Sincere] \"Gets ko naman. Okay lang din sa akin kahit tahimik lang.\"",
            "S07",
            "Thank you. Mas gusto ko rin minsan 'yung tahimik lang.",
            "Thank you. Mas gusto ko rin minsan 'yung tahimik lang."
        ));
        s06b.addChoice(new SarcasticChoice(
            "[Sarcastic] \"Akala ko naman bawal na akong magsalita.\"",
            "S07",
            "Hindi naman. Hindi lang talaga ako palasalita.",
            "\"Hindi naman. Hindi lang talaga ako palasalita.\" {S_they} answered without much expression and looked outside again."
        ));
        s06b.addChoice(new BluntChoice(
            "[Blunt] \"Ah, okay. Hindi na lang ako magsasalita.\"",
            "S07",
            "\"Ah... okay.\" {S_they} gave a small nod.",
            "\"Ah... okay.\" {S_they} gave a small nod. The conversation stopped there."
        ));
        s06b.addChoice(new ContinueChoice(
            "[Quiet] Respect the silence and watch the passing scenery.",
            "S07",
            "You decided to respect the silence and focused on the passing scenery. {S_they} seemed comfortable continuing the ride without further conversation."
        ));
        scenes.put("S06B", s06b);

        // S07: MERGE - Almost There (Conductor calls out San Juan, then leaves before choices)
        Scene s07 = new Scene("S07");
        s07.addDialogueLine("Time passed as the bus neared San Juan. The conductor stepped up the aisle, tapping his ticket puncher against the rail.");
        s07.addDialogueLine("Conductor: San Juan! San Juan na tayo—mga bababa sa San Juan, maghanda na!");
        s07.addDialogueLine("The conductor moved further down the aisle. {S_they} glanced out the window as you realized you might not have another opportunity to speak before getting off.");
        s07.addChoice(new SincereChoice(
            "[Sincere] \"Mukhang malapit na tayo sa San Juan. Ingat ka pauwi.\"",
            "S08",
            "Ikaw rin. Ingat.",
            "Ikaw rin. Ingat."
        ));
        s07.addChoice(new SarcasticChoice(
            "[Sarcastic] \"Mukhang dito na matatapos 'yung biyahe natin.\"",
            "S08",
            "(Bahagyang napangiti.) \"Oo nga. Buti naman nakarating din.\"",
            "Oo nga. Buti naman nakarating din."
        ));
        s07.addChoice(new BluntChoice(
            "[Blunt] \"San Juan na pala. Malapit na akong bumaba.\"",
            "S08",
            "Ah, sige. Ingat.",
            "Ah, sige. Ingat."
        ));
        s07.addChoice(new ContinueChoice(
            "[Quiet] Say nothing and prepare your things.",
            "S08",
            "You decided not to say anything else. You simply prepared your things and waited for your stop."
        ));
        s07.addChoice(new FlirtyChoice(
            "[Flirty] \"Sayang naman, bitin 'yung kwentuhan natin.\"",
            "S08",
            "(Napatingin sa iyo.) \"Uhmm...\" {S_they} looked away for a moment, seemingly thinking about what to say next.",
            "(Napatingin sa iyo.) \"Ah... sige.\" {S_they} looked away quietly."
        ));
        scenes.put("S07", s07);

        // S08: Before the Ride Ends (Default STANDARD branch; reconfigured dynamically by prepareFinalScene)
        scenes.put("S08", buildStandardS08());
    }

    // Builds the standard S08 exit lookback scene (Best Friends / Rivals / Just Strangers).
    private Scene buildStandardS08() {
        Scene s08 = new Scene("S08");
        s08.addDialogueLine("Conductor: Wala na ba? Wala nang bababa?");
        s08.addDialogueLine("The bus finally approached {player}'s stop. {They} stood up and prepared to leave, looking back at {s_them} one last time.");
        s08.addChoice(new SincereChoice(
            "[Sincere] \"Dito na pala ako! Teka... ano nga pala IG mo?\"",
            "ENDING",
            2,
            "(Natawa nang mahina at kinuha ang phone.) \"Sure! Follow mo na lang ako—ingat ka pauwi!\" {S_they} waved warmly as you stepped off the bus.",
            "\"Ah... sige, ingat ka.\" You gave {s_them} a polite nod before stepping off the bus."
        ) {
            @Override
            public void applyEffect(RelationshipStats stats, Momentum momentum) {
                super.applyEffect(stats, momentum);
                stats.setExchangedInstagram(true);
            }
        });
        s08.addChoice(new SarcasticChoice(
            "[Sarcastic] \"Dito na ako. 'Wag ka sanang ma-late bukas, ha?\"",
            "ENDING",
            "(Napairap nang nakangiti.) \"Mas nauna pa akong sumakay sa 'yo. Ingat na lang!\" You smirked and headed toward the exit.",
            "\"Sige. Ingat.\" {S_they} answered briefly as you made your way toward the exit."
        ));
        s08.addChoice(new BluntChoice(
            "[Blunt] \"Sige, mauna na ako. Ingat.\"",
            "ENDING",
            "\"Sige. Ingat din.\" You stepped away from the seat and headed toward the exit.",
            "\"Sige.\" You stepped away from the seat and made your way toward the exit."
        ));
        s08.addChoice(new ContinueChoice(
            "[Quiet] Give a silent nod and head for the exit.",
            "ENDING",
            "You stepped off the bus without another word and felt the cool air after the rain as the bus slowly moved away."
        ));
        return s08;
    }

    // Configures S08 right before entering it so Lovers and Blocked (Option B) play their dedicated sequences.
    public void prepareFinalScene(RelationshipStats stats) {
        if (stats != null) {
            stats.resetEndingFlags();
        }

        if (stats != null && BlockedOutcome.meetsStatThresholds(stats)) {
            s08Variant = "BLOCKED";
            stats.setStrangerWalkedOut(true);
            Scene s08 = new Scene("S08");
            s08.addDialogueLine("Conductor: Wala na ba? Wala nang bababa?");
            s08.addDialogueLine("{S_they} didn't wait for you to stand up. {S_they} abruptly grabbed {s_their} bag and stood up first.");
            s08.addDialogueLine("Stranger: Excuse me. Dito na ako.");
            s08.addDialogueLine("{S_they} walked straight past you toward the exit without looking back.");
            s08.addChoice(new ContinueChoice("Continue...", "ENDING"));
            s08.setDefaultNextSceneId("ENDING");
            scenes.put("S08", s08);
            return;
        }

        if (stats != null && LoverOutcome.meetsStatThresholds(stats)) {
            s08Variant = "LOVERS";
            Scene s08 = new Scene("S08");
            s08.addDialogueLine("Conductor: Wala na ba? Wala nang bababa?");
            s08.addDialogueLine("You: Wait—saan ka nga pala bababa?");
            s08.addDialogueLine("Stranger: Sa Lucena pa ako. Bakit?");
            s08.addDialogueLine("You: Hmm... may oras pa naman ako.");
            s08.addChoice(new FlirtyChoice(
                "[Flirty] \"Sabay tayo?\"",
                "ENDING",
                "(Nagulat saglit, then smiled softly.) \"Sige... sabay tayo.\" You stayed right there in your seat beside {s_them} as the bus continued toward Lucena.",
                "(Nagulat saglit, then smiled softly.) \"Sige... sabay tayo.\" You stayed right there in your seat beside {s_them} as the bus continued toward Lucena."
            ) {
                @Override
                public boolean isUnlocked(Momentum momentum) {
                    return true;
                }

                @Override
                public void applyEffect(RelationshipStats stats, Momentum momentum) {
                    super.applyEffect(stats, momentum);
                    stats.setRodeToLucena(true);
                }
            });
            scenes.put("S08", s08);
            return;
        }

        s08Variant = "STANDARD";
        scenes.put("S08", buildStandardS08());
    }

    public String getS08Variant() {
        return s08Variant;
    }

    // Returns the scene currently being displayed.
    public Scene getCurrentScene() {
        return scenes.get(currentSceneId);
    }

    // Looks up a scene by ID, throwing SceneNotFoundException if missing.
    public Scene getScene(String sceneId) throws SceneNotFoundException {
        if (sceneId == null || !scenes.containsKey(sceneId)) {
            throw new SceneNotFoundException(sceneId);
        }
        return scenes.get(sceneId);
    }

    // Returns the current scene ID.
    public String getCurrentSceneId() {
        return currentSceneId;
    }

    // Advances to a specific scene by ID, validating that the scene exists.
    public void advanceTo(String sceneId) throws SceneNotFoundException {
        if (sceneId == null || !scenes.containsKey(sceneId)) {
            throw new SceneNotFoundException(sceneId);
        }
        currentSceneId = sceneId;
    }

    // Determines the Two-Lane mid-ride branch based on current Momentum.
    // Called after the post-brake beat (S04A / S04B / S04C) finishes.
    public String getMomentumBranch(Momentum momentum) {
        if (momentum.getValue() >= 0) {
            return "S05A";
        } else {
            return "S05B";
        }
    }

    // Returns true when the encounter is finished (after the S08 choice).
    public boolean isGameOver() {
        return gameOver;
    }

    // Marks the encounter as finished.
    public void setGameOver(boolean gameOver) {
        this.gameOver = gameOver;
    }

    // Returns an unmodifiable view of the full scene map (for testing or inspection).
    public Map<String, Scene> getScenes() {
        return Collections.unmodifiableMap(scenes);
    }
}
