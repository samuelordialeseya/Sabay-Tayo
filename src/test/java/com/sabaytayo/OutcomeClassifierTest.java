package com.sabaytayo;

import java.util.HashSet;
import java.util.Set;

// Tests all five Outcome subclasses and OutcomeClassifier priority rules.
public class OutcomeClassifierTest {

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
        OutcomeClassifier classifier = new OutcomeClassifier();

        // 1. Default stats -> AcquaintanceOutcome
        RelationshipStats defaultStats = new RelationshipStats();
        check("Default stats -> AcquaintanceOutcome",
                classifier.classify(defaultStats) instanceof AcquaintanceOutcome);

        // 2. Blocked ending (Annoyance >= 32 + stranger walked out in S08)
        RelationshipStats blockedStats = new RelationshipStats();
        blockedStats.adjustAnnoyance(22); // 10 + 22 = 32
        check("Annoyance 32 without strangerWalkedOut -> NOT BlockedOutcome",
                !(classifier.classify(blockedStats) instanceof BlockedOutcome));
        blockedStats.setStrangerWalkedOut(true);
        check("Annoyance 32 + strangerWalkedOut -> BlockedOutcome",
                classifier.classify(blockedStats) instanceof BlockedOutcome);

        // 3. Priority check: Blocked beats Rival even if Respect >= 50 and Trust < 50
        blockedStats.adjustRespect(20); // 60
        check("Blocked takes priority over Rival",
                classifier.classify(blockedStats) instanceof BlockedOutcome);

        // 4. Lover ending (Trust >= 58, Attraction >= 40, Annoyance < 24 + rodeToLucena)
        RelationshipStats loverStats = new RelationshipStats();
        loverStats.adjustTrust(20);      // 60
        loverStats.adjustAttraction(15); // 45
        loverStats.adjustRespect(15);    // 55
        check("High Trust + Attraction without rodeToLucena -> AcquaintanceOutcome (not Lover)",
                classifier.classify(loverStats) instanceof AcquaintanceOutcome);
        loverStats.setExchangedInstagram(true);
        loverStats.setRodeToLucena(true);
        check("Lover takes priority over BestFriend when both flags/thresholds met",
                classifier.classify(loverStats) instanceof LoverOutcome);

        // 5. Best Friend ending (Trust >= 60, Respect >= 48, Annoyance < 24 + exchangedInstagram)
        RelationshipStats friendStats = new RelationshipStats();
        friendStats.adjustTrust(20);   // 60
        friendStats.adjustRespect(8);  // 48
        check("Trust 60 + Respect 48 without exchangedInstagram -> AcquaintanceOutcome (not BestFriend)",
                classifier.classify(friendStats) instanceof AcquaintanceOutcome);
        friendStats.setExchangedInstagram(true);
        check("Trust 60 + Respect 48 + exchangedInstagram -> BestFriendOutcome",
                classifier.classify(friendStats) instanceof BestFriendOutcome);

        // 6. Rival ending (Respect >= 50, Annoyance >= 22, Trust < 50)
        RelationshipStats rivalStats = new RelationshipStats();
        rivalStats.adjustRespect(10);   // 50
        rivalStats.adjustAnnoyance(12); // 22
        check("Respect 50 + Annoyance 22 + Trust 40 -> RivalOutcome",
                classifier.classify(rivalStats) instanceof RivalOutcome);

        // 7. Polymorphic Ending CG, badge, and distinct BGM paths on all 5 Outcome classes
        Outcome[] allOutcomes = {
            new BlockedOutcome(), new LoverOutcome(), new BestFriendOutcome(),
            new RivalOutcome(), new AcquaintanceOutcome()
        };
        Set<String> endingBgms = new HashSet<>();
        for (Outcome o : allOutcomes) {
            check(o.getTitle() + " provides Ending CG path",
                    o.getEndingCgPath() != null && o.getEndingCgPath().startsWith("/assets/CG/cg_ending_"));
            check(o.getTitle() + " provides Badge path",
                    o.getBadgePath() != null && o.getBadgePath().startsWith("/assets/ui/endings/badge_ending_"));
            String bgmPath = o.getEndingBgmPath();
            check(o.getTitle() + " provides Ending BGM path",
                    bgmPath != null && bgmPath.startsWith("/assets/AUDIO/bgm_ending_") && bgmPath.endsWith(".mp3"));
            check(o.getTitle() + " BGM resource exists",
                    OutcomeClassifierTest.class.getResource(bgmPath) != null);
            endingBgms.add(bgmPath);
        }
        check("All 5 endings have distinct BGM tracks", endingBgms.size() == 5);
        check("Main Menu BGM resource exists",
                OutcomeClassifierTest.class.getResource(GameApplication.BGM_MENU_PATH) != null);
        check("Sudden Brake BGM resource exists",
                OutcomeClassifierTest.class.getResource(GameApplication.BGM_SUDDEN_BRAKE_PATH) != null);
        check("BlockedOutcome uses cold BGM tone", new BlockedOutcome().isColdTone());
        check("LoverOutcome plays reveal chime", new LoverOutcome().playsChimeOnReveal());
        check("LoverOutcome uses 2500ms BGM fade-in", new LoverOutcome().getEndingBgmFadeInMs() == 2500);
        check("Default outcomes use 0ms BGM fade-in", new AcquaintanceOutcome().getEndingBgmFadeInMs() == 0);

        // 8. Null guard
        boolean threwNull = false;
        try {
            classifier.classify(null);
        } catch (IllegalArgumentException e) {
            threwNull = true;
        }
        check("Null stats throws IllegalArgumentException", threwNull);

        System.out.println("\n===== OUTCOME CLASSIFIER TEST SUMMARY =====");
        System.out.println("Passed: " + passed + " | Failed: " + failed);
        if (failed > 0) {
            throw new AssertionError("OutcomeClassifierTest had " + failed + " failure(s).");
        }
    }
}
