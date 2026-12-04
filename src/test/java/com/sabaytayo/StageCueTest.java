package com.sabaytayo;

import java.io.File;
import java.util.HashSet;
import java.util.Set;

// Tests StageCue beat-by-beat camera cuts, CG hooks, sprite visibility, and choice reactions.
public class StageCueTest {

    private static int passed = 0;
    private static int failed = 0;

    private static void check(String label, boolean condition) {
        if (condition) {
            System.out.println("PASS: " + label);
            passed++;
        } else {
            System.out.println("FAIL: " + label);
            failed++;
        }
    }

    public static void main(String[] args) {
        Momentum warmM = new Momentum();
        warmM.adjust(3);

        // S01 Beat 0–1: MC waiting at the bus stop -> eyes light up ("Oh, here's the bus!")
        StageCue s01b0 = StageCue.forSceneBeat("S01", 0, warmM);
        check("S01 Beat 0 maps to bus stop wait CG", StageCue.CG_BUS_STOP_WAIT.equals(s01b0.getCgPath()));
        check("S01 Beat 0 hides floating sprites during bus stop CG", !s01b0.isShowMale() && !s01b0.isShowFem());

        StageCue s01b1 = StageCue.forSceneBeat("S01", 1, warmM);
        check("S01 Beat 1 switches to arrival smile bus stop CG", StageCue.CG_BUS_STOP_WAIT1.equals(s01b1.getCgPath()));
        check("S01 Beat 1 triggers bus headlight arrival effect",
                s01b1.getEffectType() == StageCue.EffectType.BUS_HEADLIGHT_ARRIVAL);

        // S01 Beat 2: Stranger seated in bus aisle CG before MC asks to sit (no floating sprites)
        StageCue s01b2 = StageCue.forSceneBeat("S01", 2, warmM);
        check("S01 Beat 2 maps to boarding CG", StageCue.CG_BOARDING.equals(s01b2.getCgPath()));
        check("S01 Beat 2 hides floating sprites so she stays seated in BG", !s01b2.isShowMale() && !s01b2.isShowFem());

        // S01 Beat 3: Ask-seat CG ("Excuse me, may nakaupo ba rito?")
        StageCue s01b3 = StageCue.forSceneBeat("S01", 3, warmM);
        check("S01 Beat 3 maps to ask-seat CG", StageCue.CG_ASK_SEAT.equals(s01b3.getCgPath()));

        // S01 Beat 4: Keeps ask-seat CG until advancing past this line into S02
        StageCue s01b4 = StageCue.forSceneBeat("S01", 4, warmM);
        check("S01 Beat 4 keeps ask-seat CG until advancing", StageCue.CG_ASK_SEAT.equals(s01b4.getCgPath()));

        // S02 Beat 0: Traffic built up window CG
        StageCue s02b0 = StageCue.forSceneBeat("S02", 0, warmM);
        check("S02 Beat 0 maps to traffic window CG", StageCue.CG_TRAFFIC_WINDOW.equals(s02b0.getCgPath()));

        // S03 Beat 0: Neutral silence pause ("...."); Beat 1: Sudden brake CG + SFX + jolt; Beat 2: Head thud SFX ("Aray!")
        StageCue s03b0 = StageCue.forSceneBeat("S03", 0, warmM);
        check("S03 Beat 0 resets both sprites to neutral before brake (with earphones)",
                s03b0.getCgPath() == null && "neutral".equals(s03b0.getMaleMood())
                        && "neutral_earphones".equals(s03b0.getFemMood()) && !s03b0.isPlayBrakeSfx());
        StageCue s03b1 = StageCue.forSceneBeat("S03", 1, warmM);
        check("S03 Beat 1 maps to sudden brake CG", StageCue.CG_SUDDEN_BRAKE.equals(s03b1.getCgPath()));
        check("S03 Beat 1 keeps surprised_earphones for pre-brake buildup", "surprised_earphones".equals(s03b1.getFemMood()));
        check("S03 Beat 1 triggers brake SFX and jolt", s03b1.isPlayBrakeSfx() && s03b1.getEffectType() == StageCue.EffectType.BRAKE_JOLT);
        StageCue s03b2 = StageCue.forSceneBeat("S03", 2, warmM);
        check("S03 Beat 2 triggers head thud SFX and wince_earphones",
                s03b2.isPlayHeadThudSfx() && !s03b2.isPlayBrakeSfx() && "wince_earphones".equals(s03b2.getFemMood()));

        // S05A Beat 0: Phone notification SFX + black reset fade; S07 Beats 0-2: Conductor enters (3 sprites) -> calls stop -> leaves
        StageCue s05ab0 = StageCue.forSceneBeat("S05A", 0, warmM);
        check("S05A Beat 0 triggers phone notification SFX", s05ab0.isPlayPhoneNotificationSfx());
        check("S05A Beat 0 uses black fade reset transition", s05ab0.isFadeResetTransition());
        StageCue s07b0 = StageCue.forSceneBeat("S07", 0, warmM);
        StageCue s07b1 = StageCue.forSceneBeat("S07", 1, warmM);
        StageCue s07b2 = StageCue.forSceneBeat("S07", 2, warmM);
        check("S07 Beat 0 brings conductor on stage with MC and Stranger (3 sprites)",
                s07b0.isShowMale() && s07b0.isShowFem() && s07b0.isShowConductor());
        check("S07 Beat 1 keeps all 3 sprites visible while conductor calls stop",
                s07b1.isShowMale() && s07b1.isShowFem() && s07b1.isShowConductor());
        check("S07 Beat 2 hides conductor when he moves down the aisle",
                s07b2.isShowMale() && s07b2.isShowFem() && !s07b2.isShowConductor());

        // S04A Beat 0: Returns to normal sprites (earphoned)
        StageCue s04a = StageCue.forSceneBeat("S04A", 0, warmM);
        check("S04A returns to earphoned sprites after S03 CG", s04a.getCgPath() == null && "shy_earphones".equals(s04a.getFemMood()));
        StageCue s04a1 = StageCue.forSceneBeat("S04A", 1, warmM);
        check("S04A beat 1 warms up to warm_smile_earphones", s04a1.getCgPath() == null && "warm_smile_earphones".equals(s04a1.getFemMood()));

        // S04B: Warm sarcastic path vs. Cold unamused path (earphoned)
        Momentum coldM = new Momentum();
        coldM.adjust(-1);
        StageCue s04bWarm = StageCue.forSceneBeat("S04B", 0, warmM);
        StageCue s04bCold = StageCue.forSceneBeat("S04B", 0, coldM);
        check("S04B warm path uses warm_smile_earphones and gentle nod",
                s04bWarm.getCgPath() == null && "warm_smile_earphones".equals(s04bWarm.getFemMood())
                        && s04bWarm.getEffectType() == StageCue.EffectType.GENTLE_NOD);
        check("S04B cold path keeps annoyed_earphones mood instead of shy/apologetic",
                s04bCold.getCgPath() == null && "annoyed_earphones".equals(s04bCold.getFemMood())
                        && "awkward".equals(s04bCold.getMaleMood())
                        && s04bCold.getEffectType() == StageCue.EffectType.AWKWARD_SLUMP);

        // S06A Warm earphone CG & S08 Exit lookback CG
        StageCue s06a = StageCue.forSceneBeat("S06A", 0, warmM);
        check("S06A maps to warm earphone smile CG", StageCue.CG_WARM_SMILE.equals(s06a.getCgPath()));

        StageCue s08b0 = StageCue.forSceneBeat("S08", 0, warmM, "STANDARD");
        check("Standard S08 Beat 0 shows conductor cameo on two-seat stage",
                s08b0.getCgPath() == null && s08b0.isShowConductor() && s08b0.isShowMale() && s08b0.isShowFem());
        StageCue s08b1 = StageCue.forSceneBeat("S08", 1, warmM, "STANDARD");
        check("Standard S08 Beat 1 uses sprite stage before Ending CG",
                s08b1.getCgPath() == null && s08b1.isShowMale() && s08b1.isShowFem());

        StageCue s08Lovers2 = StageCue.forSceneBeat("S08", 2, warmM, "LOVERS");
        check("Lovers S08 Beat 2 stays seated with no CG",
                s08Lovers2.getCgPath() == null && s08Lovers2.isShowMale() && s08Lovers2.isShowFem());

        StageCue s08Blocked3 = StageCue.forSceneBeat("S08", 3, warmM, "BLOCKED");
        check("Blocked S08 Beat 3 hides Stranger after walking past MC",
                s08Blocked3.isShowMale() && !s08Blocked3.isShowFem());
        check("S01 Beat 3 hides MC sprite until seated on fallback", !s01b3.isShowMale() && s01b3.isShowFem());
        check("CG description returns shot text for bus stop CG", !StageCue.getCgDescription(StageCue.CG_BUS_STOP_WAIT).isEmpty());
        check("CG description returns shot text for missing placeholder", !StageCue.getCgDescription(StageCue.CG_SUDDEN_BRAKE).isEmpty());

        // Choice reaction beats
        FlirtyChoice flirty = new FlirtyChoice("[Flirty] Test", "S07", "She smiled softly.", "Okay.");
        StageCue speakCue = StageCue.forChoiceSpeakBeat(flirty, "S06A");
        StageCue reactCue = StageCue.forChoiceReactionBeat(flirty, "She smiled softly.", warmM, "S06A");
        check("Flirty speak beat stays in steady two-seat framing with smirk", speakCue.getCameraAngle() == StageCue.CameraAngle.TWO_SEAT && "smirk".equals(speakCue.getMaleMood()));
        check("Flirty warm reaction in S06A focuses on stranger with non-earphoned kilig fluster",
                reactCue.getCameraAngle() == StageCue.CameraAngle.FOCUS_RIGHT && "flustered".equals(reactCue.getFemMood()) && reactCue.getEffectType() == StageCue.EffectType.KILIG_FLUSTER);

        // S02 traffic line uses neutral_talking_earphones; narration beat drops back to neutral_earphones
        SincereChoice traffic = new SincereChoice("[Sincere] \"Ang traffic ngayon, no? Mukhang matatagalan pa tayo rito.\"",
                "S03", "\"Oo nga eh.\" She glanced at you.", "\"Oo nga eh.\"");
        StageCue trafficSpeakCue = StageCue.forChoiceSpeakBeat(traffic, "S02");
        StageCue trafficCue = StageCue.forChoiceReactionBeat(traffic, "\"Oo nga eh.\" She glanced at you.", warmM, "S02");
        check("S02 traffic speak uses sincere", "sincere".equals(trafficSpeakCue.getMaleMood()));
        check("S02 traffic reply uses neutral_talking_earphones", "neutral_talking_earphones".equals(trafficCue.getFemMood()));
        check("Narration beat of S02 traffic reply uses neutral_earphones",
                "neutral_earphones".equals(StageCue.adjustReactionBeat(trafficCue, "Narrator", true).getFemMood()));
        check("S02 traffic warm reaction resolves part 1 VO",
                "/assets/AUDIO/vo/vo_s02_stranger_sincere_warm.mp3".equals(
                        StageCue.resolveChoiceReactionVoicePath("S02", "STANDARD", traffic, warmM, 0)));
        check("S02 traffic warm reaction resolves part 2 VO",
                "/assets/AUDIO/vo/vo_s02_stranger_sincere_warm_2.mp3".equals(
                        StageCue.resolveChoiceReactionVoicePath("S02", "STANDARD", traffic, warmM, 1)));

        // S03 sudden brake check-in uses concerned MC sprite + wincing_talking_earphones FEM-C sprite
        SincereChoice brakeCheck = new SincereChoice("[Sincere] \"Okay ka lang? Nasaktan ka ba? Baka nahihilo ka?\"",
                "S04A", "\"Oo, okay lang naman.\"", "\"Oo, okay lang naman.\"");
        StageCue brakeSpeak = StageCue.forChoiceSpeakBeat(brakeCheck, "S03");
        StageCue brakeReact = StageCue.forChoiceReactionBeat(brakeCheck, "\"Oo, okay lang naman.\"", warmM, "S03");
        check("S03 brake check-in speak uses concerned MC", "concerned".equals(brakeSpeak.getMaleMood()));
        check("S03 brake check-in reply uses concerned MC and wincing_talking_earphones FEM-C",
                "concerned".equals(brakeReact.getMaleMood()) && "wincing_talking_earphones".equals(brakeReact.getFemMood()));
        check("S03 brake check-in narration drops to wince_earphones",
                "wince_earphones".equals(StageCue.adjustReactionBeat(brakeReact, "Narrator", true).getFemMood()));

        // S05A Flirty warm keeps earphones through flustered -> flustered_laugh transition
        StageCue s05aFlirty = StageCue.forChoiceReactionBeat(flirty, "She smiled softly.", warmM, "S05A");
        check("S05A Flirty narration beat keeps flustered_earphones",
                "flustered_earphones".equals(StageCue.adjustReactionBeat(s05aFlirty, "Narrator", false).getFemMood()));
        check("S05A Flirty spoken beat switches to flustered_laugh_earphones",
                "flustered_laugh_earphones".equals(StageCue.adjustReactionBeat(s05aFlirty, "Amara", false).getFemMood()));

        // S06B Cold Lane keeps earphones while S07 drops earphones
        StageCue s06bCold = StageCue.forSceneBeat("S06B", 2, coldM);
        StageCue s07Cold = StageCue.forSceneBeat("S07", 0, coldM);
        check("S06B Beat 2 keeps neutral_earphones", "neutral_earphones".equals(s06bCold.getFemMood()));
        check("S07 Beat 0 drops earphones", "surprised".equals(s07Cold.getFemMood()));

        // After the flustered reaction (non-earphoned), her spoken lines switch to flustered_laugh
        StageCue flusteredCue = StageCue.forChoiceReactionBeat(flirty, "She smiled softly.", warmM, "S06A");
        check("Flirty narration beat keeps flustered",
                "flustered".equals(StageCue.adjustReactionBeat(flusteredCue, "Narrator", false).getFemMood()));
        check("Flirty spoken beat switches to flustered_laugh",
                "flustered_laugh".equals(StageCue.adjustReactionBeat(flusteredCue, "Amara", false).getFemMood()));
        check("Narration after she spoke stays flustered_laugh",
                "flustered_laugh".equals(StageCue.adjustReactionBeat(flusteredCue, "Narrator", true).getFemMood()));

        BluntChoice blunt = new BluntChoice("[Blunt] Test", "S07", "Okay.", "Okay.");
        StageCue bluntReact = StageCue.forChoiceReactionBeat(blunt, "Okay.", warmM);
        check("Blunt reaction keeps steady two-seat framing without zoom", bluntReact.getCameraAngle() == StageCue.CameraAngle.TWO_SEAT);

        ContinueChoice quiet = new ContinueChoice("[Quiet] Look outside.", "S03", "Quiet rain.");
        StageCue quietCue = StageCue.forChoiceSpeakBeat(quiet);
        check("Quiet choice switches to rainy window CG", StageCue.CG_QUIET_WINDOW.equals(quietCue.getCgPath()));

        // Voiceover mapping coverage: every resolved path exists and every MP3 in assets/AUDIO/vo/ is reachable
        Set<String> referencedVoFiles = new HashSet<>();
        Encounter voEncounter = new Encounter();
        String[] s08Variants = new String[]{"STANDARD", "LOVERS", "BLOCKED"};
        boolean allResolvedExist = true;

        check("S07 conductor beat has no voiceover",
                StageCue.resolveSceneVoicePath("S07", 1, "STANDARD") == null);
        for (String v : s08Variants) {
            check("S08 (" + v + ") conductor beat has no voiceover",
                    StageCue.resolveSceneVoicePath("S08", 0, v) == null);
        }

        for (String sceneId : voEncounter.getScenes().keySet()) {
            if ("S08".equals(sceneId)) {
                continue;
            }
            Scene sc = voEncounter.getScenes().get(sceneId);
            for (int i = 0; i < sc.getDialogueLines().size(); i++) {
                String path = StageCue.resolveSceneVoicePath(sceneId, i, "STANDARD");
                if (path != null) {
                    String fname = path.substring(path.lastIndexOf('/') + 1);
                    referencedVoFiles.add(fname);
                    if (StageCue.class.getResource(path) == null) {
                        allResolvedExist = false;
                    }
                }
            }
            for (DialogueChoice ch : sc.getChoices()) {
                if (!ch.isSpokenChoice()) {
                    continue;
                }
                String speakPath = StageCue.resolveChoiceSpeakVoicePath(sceneId, "STANDARD", ch);
                if (speakPath == null || StageCue.class.getResource(speakPath) == null) {
                    allResolvedExist = false;
                } else {
                    referencedVoFiles.add(speakPath.substring(speakPath.lastIndexOf('/') + 1));
                }
                for (Momentum testM : new Momentum[]{warmM, coldM}) {
                    for (int part = 0; part < 2; part++) {
                        String reactPath = StageCue.resolveChoiceReactionVoicePath(sceneId, "STANDARD", ch, testM, part);
                        if (reactPath != null) {
                            if (StageCue.class.getResource(reactPath) == null) {
                                allResolvedExist = false;
                            }
                            referencedVoFiles.add(reactPath.substring(reactPath.lastIndexOf('/') + 1));
                        }
                    }
                }
            }
        }

        // Check all 3 S08 branches (STANDARD, LOVERS, BLOCKED)
        RelationshipStats loversStats = new RelationshipStats();
        loversStats.adjustTrust(30);
        loversStats.adjustAttraction(20);
        RelationshipStats blockedStats = new RelationshipStats();
        blockedStats.adjustAnnoyance(30);
        RelationshipStats standardStats = new RelationshipStats();
        RelationshipStats[] s08Stats = new RelationshipStats[]{standardStats, loversStats, blockedStats};

        for (int v = 0; v < s08Variants.length; v++) {
            voEncounter.prepareFinalScene(s08Stats[v]);
            Scene s08 = voEncounter.getScenes().get("S08");
            String variant = voEncounter.getS08Variant();
            for (int i = 0; i < s08.getDialogueLines().size(); i++) {
                String path = StageCue.resolveSceneVoicePath("S08", i, variant);
                if (path != null) {
                    String fname = path.substring(path.lastIndexOf('/') + 1);
                    referencedVoFiles.add(fname);
                    if (StageCue.class.getResource(path) == null) {
                        allResolvedExist = false;
                    }
                }
            }
            for (DialogueChoice ch : s08.getChoices()) {
                if (!ch.isSpokenChoice()) {
                    continue;
                }
                String speakPath = StageCue.resolveChoiceSpeakVoicePath("S08", variant, ch);
                if (speakPath == null || StageCue.class.getResource(speakPath) == null) {
                    allResolvedExist = false;
                } else {
                    referencedVoFiles.add(speakPath.substring(speakPath.lastIndexOf('/') + 1));
                }
                for (Momentum testM : new Momentum[]{warmM, coldM}) {
                    String reactPath = StageCue.resolveChoiceReactionVoicePath("S08", variant, ch, testM);
                    if (reactPath != null) {
                        if (StageCue.class.getResource(reactPath) == null) {
                            allResolvedExist = false;
                        }
                        referencedVoFiles.add(reactPath.substring(reactPath.lastIndexOf('/') + 1));
                    }
                }
            }
        }

        check("All resolved scene & choice VO paths exist as resources", allResolvedExist);

        File voFolder = new File("src/main/resources/assets/AUDIO/vo");
        File[] diskFiles = voFolder.listFiles((dir, name) -> name.endsWith(".mp3"));
        boolean allDiskReferenced = diskFiles != null && diskFiles.length == 90;
        if (diskFiles != null) {
            for (File f : diskFiles) {
                if (!referencedVoFiles.contains(f.getName())) {
                    allDiskReferenced = false;
                    System.out.println("UNREACHABLE VO FILE: " + f.getName());
                }
            }
        }
        check("All 90 VO MP3 files in assets/AUDIO/vo are reachable by StageCue", allDiskReferenced);

        System.out.println("\n===== STAGE CUE TEST SUMMARY =====");
        System.out.println("Passed: " + passed + " | Failed: " + failed);
        if (failed > 0) {
            throw new AssertionError("StageCueTest had " + failed + " failure(s).");
        }
    }
}
