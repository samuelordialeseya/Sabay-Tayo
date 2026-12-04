package com.sabaytayo;

import java.net.URL;
import javafx.animation.Interpolator;
import javafx.animation.KeyFrame;
import javafx.animation.KeyValue;
import javafx.animation.PauseTransition;
import javafx.animation.Timeline;
import javafx.application.Application;
import javafx.application.Platform;
import javafx.geometry.Pos;
import javafx.geometry.Rectangle2D;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.image.Image;
import javafx.scene.layout.HBox;
import javafx.scene.layout.Region;
import javafx.scene.layout.StackPane;
import javafx.scene.media.AudioClip;
import javafx.scene.media.Media;
import javafx.scene.media.MediaPlayer;
import javafx.scene.paint.Color;
import javafx.stage.Screen;
import javafx.stage.Stage;
import javafx.stage.StageStyle;
import javafx.util.Duration;

// Main JavaFX Application class managing the window stage and transitions across views.
public class GameApplication extends Application {

    public static final String BGM_MENU_PATH = "/assets/AUDIO/bgm_main_menu.mp3";
    public static final String BGM_WARM_PATH = "/assets/AUDIO/closer_acoustic.mp3";
    public static final String BGM_COLD_PATH = "/assets/AUDIO/bgm_cold_melancholy.mp3";
    public static final String BGM_SUDDEN_BRAKE_PATH = "/assets/AUDIO/bgm_sudden_brake.mp3";
    private static final String AMBIENT_RAIN_BUS_PATH = "/assets/AUDIO/sfx_rain_bus_loop.mp3";
    private static final double DEFAULT_BGM_VOLUME = 0.14;
    private static final double DEFAULT_SFX_VOLUME = 0.45;
    private static final double DEFAULT_VOICE_VOLUME = 0.85;
    private static final double AMBIENT_RAIN_SCALE = 0.25;

    private Stage primaryStage;
    private Scene activeScene;
    private StackPane viewContainer;
    private StackPane loadingOverlay;
    private Label loadingLabel;
    private Timeline transitionTimeline;
    private PauseTransition transitionPause;
    private boolean isTransitioning = false;
    private MediaPlayer bgmPlayer;
    private Timeline bgmFadeTimeline;
    private String currentBgmPath = null;
    private boolean musicMuted = false;
    private double musicVolume = DEFAULT_BGM_VOLUME;

    // Continuous bus/rain ambient loop (active during S01-S08)
    private MediaPlayer ambientPlayer;
    private boolean ambientActive = false;

    // One-shot character voiceover player (plays alongside BGM and rain ambience)
    private MediaPlayer voicePlayer;
    private double voiceVolume = DEFAULT_VOICE_VOLUME;
    private Runnable onVoiceFinishedCallback;

    // UI & story sound effects
    private AudioClip textBlipClip;
    private AudioClip clickClip;
    private AudioClip hoverClip;
    private AudioClip busHornClip;
    private AudioClip brakeClip;
    private AudioClip headThudClip;
    private AudioClip headThudSecondaryClip;
    private AudioClip phoneNotificationClip;
    private boolean sfxMuted = false;
    private double sfxVolume = DEFAULT_SFX_VOLUME;

    // Shared VN presentation settings
    private int typingDelayMs = 18;
    private boolean cgPlaceholderEnabled = true;

    private RelationshipStats stats;
    private Momentum momentum;
    private EncounterView activeEncounterView;

    private Player player;
    private Stranger stranger;

    public GameApplication() {
        try {
            this.player = new Player("Sam", Pronouns.THEY_THEM);
        } catch (InvalidNameException e) {
            // Default name is always valid
        }
        this.stranger = new Stranger(Pronouns.SHE_HER);
    }

    @Override
    public void start(Stage stage) {
        this.primaryStage = stage;
        stage.setTitle("Sabay Tayo? — a branching bus-ride dialogue game");
        Image appIcon = ImageLoader.load("/assets/ui/app_icon.png");
        if (appIcon != null) {
            stage.getIcons().add(appIcon);
        }
        stage.initStyle(StageStyle.UNDECORATED);
        stage.setResizable(true);

        Rectangle2D bounds = Screen.getPrimary().getBounds();
        stage.setX(bounds.getMinX());
        stage.setY(bounds.getMinY());
        stage.setWidth(bounds.getWidth());
        stage.setHeight(bounds.getHeight());
        stage.setFullScreen(true);
        stage.setFullScreenExitHint("");
        stage.setFullScreenExitKeyCombination(javafx.scene.input.KeyCombination.NO_MATCH);

        // Keep fullscreen when restored from taskbar
        stage.iconifiedProperty().addListener((obs, wasIconified, isIconified) -> {
            if (!isIconified) {
                stage.setFullScreen(true);
            }
        });

        startBackgroundMusic();
        loadSoundEffects();
        showStart();
        stage.show();
    }

    // Loads lightweight sound effects (prefers .mp3 if team adds custom files, falls back to .wav).
    private void loadSoundEffects() {
        textBlipClip = loadAudioClip("/assets/AUDIO/sfx_text_blip.mp3", "/assets/AUDIO/sfx_text_blip.wav");
        clickClip = loadAudioClip("/assets/AUDIO/sfx_choice_click.mp3", "/assets/AUDIO/sfx_choice_click.wav");
        hoverClip = loadAudioClip("/assets/AUDIO/sfx_hover.mp3", "/assets/AUDIO/sfx_hover.wav");
        busHornClip = loadAudioClip("/assets/AUDIO/sfx_bus_horn.mp3", null);
        brakeClip = loadAudioClip("/assets/AUDIO/sfx_bus_brake.mp3", "/assets/AUDIO/sfx_bus_brake.wav");
        headThudClip = loadAudioClip("/assets/AUDIO/sfx_head_thud.mp3", null);
        headThudSecondaryClip = loadAudioClip("/assets/AUDIO/sfx_head_thud2.mp3", null);
        phoneNotificationClip = loadAudioClip("/assets/AUDIO/sfx_phone_notification.mp3", null);
    }

    private AudioClip loadAudioClip(String primaryPath, String fallbackPath) {
        try {
            URL url = getClass().getResource(primaryPath);
            if (url == null && fallbackPath != null) {
                url = getClass().getResource(fallbackPath);
            }
            if (url != null) {
                return new AudioClip(url.toExternalForm());
            }
        } catch (Exception e) {
            System.err.println("Notice: Could not load SFX " + primaryPath + ": " + e.getMessage());
        }
        return null;
    }

    public void playTextBlip() {
        if (!sfxMuted && textBlipClip != null) {
            textBlipClip.play(sfxVolume * 0.35);
        }
    }

    public void playClickSfx() {
        if (!sfxMuted && clickClip != null) {
            clickClip.play(sfxVolume * 0.75);
        }
    }

    public void playHoverSfx() {
        if (!sfxMuted && hoverClip != null) {
            hoverClip.play(sfxVolume * 0.40);
        }
    }

    public void playBusHornSfx() {
        if (!sfxMuted && busHornClip != null) {
            busHornClip.play(Math.min(1.0, sfxVolume * 1.45));
        }
    }

    public void playBrakeSfx() {
        if (!sfxMuted && brakeClip != null) {
            brakeClip.play(Math.min(1.0, sfxVolume * 1.55));
        }
    }

    public void playHeadThudSfx() {
        if (!sfxMuted && headThudClip != null) {
            headThudClip.play(Math.min(1.0, sfxVolume * 2.2));
        }
    }

    public void playHeadThudSecondarySfx() {
        if (!sfxMuted && headThudSecondaryClip != null) {
            headThudSecondaryClip.play(Math.min(1.0, sfxVolume * 1.95));
        }
    }

    public void playPhoneNotificationSfx() {
        if (!sfxMuted && phoneNotificationClip != null) {
            phoneNotificationClip.play(sfxVolume * 0.70);
        }
    }

    public int getTypingDelayMs() {
        return typingDelayMs;
    }

    public boolean isCgPlaceholderEnabled() {
        return cgPlaceholderEnabled;
    }

    // Loads and loops the main menu background track on startup.
    private void startBackgroundMusic() {
        switchBackgroundMusic(BGM_MENU_PATH);
    }

    // Stops and disposes the active background music track (e.g. tense silence before the sudden brake).
    public void stopBackgroundMusic() {
        if (bgmFadeTimeline != null) {
            bgmFadeTimeline.stop();
            bgmFadeTimeline = null;
        }
        if (bgmPlayer != null) {
            bgmPlayer.stop();
            bgmPlayer.dispose();
            bgmPlayer = null;
        }
        currentBgmPath = null;
    }

    // Switches the looping background music track across menus, dialogue lanes, sudden brake, and endings.
    public void switchBackgroundMusic(String resourcePath) {
        switchBackgroundMusic(resourcePath, 0);
    }

    // Switches the looping background music track with an optional volume fade-in (in milliseconds).
    public void switchBackgroundMusic(String resourcePath, int fadeInMs) {
        if (resourcePath == null) {
            return;
        }
        if (bgmPlayer != null && resourcePath.equals(currentBgmPath)) {
            return;
        }
        stopBackgroundMusic();
        currentBgmPath = resourcePath;
        try {
            URL audioUrl = getClass().getResource(resourcePath);
            if (audioUrl == null) {
                System.err.println("Notice: Could not find background music at " + resourcePath);
                return;
            }
            Media media = new Media(audioUrl.toExternalForm());
            bgmPlayer = new MediaPlayer(media);
            bgmPlayer.setCycleCount(MediaPlayer.INDEFINITE);
            bgmPlayer.setMute(musicMuted);
            if (fadeInMs > 0) {
                bgmPlayer.setVolume(0.0);
                bgmPlayer.play();
                bgmFadeTimeline = new Timeline(
                        new KeyFrame(javafx.util.Duration.ZERO, new KeyValue(bgmPlayer.volumeProperty(), 0.0)),
                        new KeyFrame(javafx.util.Duration.millis(fadeInMs), new KeyValue(bgmPlayer.volumeProperty(), musicVolume))
                );
                bgmFadeTimeline.setOnFinished(e -> bgmFadeTimeline = null);
                bgmFadeTimeline.play();
            } else {
                bgmPlayer.setVolume(musicVolume);
                bgmPlayer.play();
            }
        } catch (Exception e) {
            System.err.println("Notice: Could not play background music: " + e.getMessage());
        }
    }

    // Starts the continuous rain + bus engine ambient loop for scenes S01-S08.
    public void startBusAmbience() {
        ambientActive = true;
        try {
            if (ambientPlayer == null) {
                URL audioUrl = getClass().getResource(AMBIENT_RAIN_BUS_PATH);
                if (audioUrl == null) {
                    System.err.println("Notice: Could not find ambient loop at " + AMBIENT_RAIN_BUS_PATH);
                    return;
                }
                Media media = new Media(audioUrl.toExternalForm());
                ambientPlayer = new MediaPlayer(media);
                ambientPlayer.setCycleCount(MediaPlayer.INDEFINITE);
            }
            syncAmbientAudioState();
            ambientPlayer.play();
        } catch (Exception e) {
            System.err.println("Notice: Could not play bus ambience: " + e.getMessage());
        }
    }

    // Pauses the bus/rain ambient loop outside of the encounter scenes.
    public void stopBusAmbience() {
        ambientActive = false;
        if (ambientPlayer != null) {
            ambientPlayer.pause();
        }
    }

    // Plays a one-shot voiceover clip alongside BGM and rain ambience, replacing any active line.
    // Returns true if the audio resource was found and playback started.
    public boolean playVoiceOver(String resourcePath) {
        stopVoiceOver();
        if (resourcePath == null) {
            return false;
        }
        try {
            URL audioUrl = getClass().getResource(resourcePath);
            if (audioUrl == null) {
                return false; // Skip unrecorded lines cleanly (e.g. unvoiced Conductor takes)
            }
            Media media = new Media(audioUrl.toExternalForm());
            MediaPlayer player = new MediaPlayer(media);
            player.setVolume(voiceVolume);
            player.setOnEndOfMedia(() -> {
                if (voicePlayer != player) {
                    return;
                }
                Runnable done = onVoiceFinishedCallback;
                stopVoiceOver();
                if (done != null) {
                    done.run();
                }
            });
            player.setOnError(() -> {
                if (voicePlayer != player) {
                    return;
                }
                Runnable done = onVoiceFinishedCallback;
                stopVoiceOver();
                if (done != null) {
                    done.run();
                }
            });
            voicePlayer = player;
            player.play();
            return true;
        } catch (Exception e) {
            System.err.println("Notice: Could not play voiceover " + resourcePath + ": " + e.getMessage());
            return false;
        }
    }

    public void setOnVoiceFinished(Runnable callback) {
        onVoiceFinishedCallback = callback;
    }

    // Stops and disposes the active voiceover player immediately.
    public void stopVoiceOver() {
        onVoiceFinishedCallback = null;
        if (voicePlayer != null) {
            voicePlayer.stop();
            voicePlayer.dispose();
            voicePlayer = null;
        }
    }

    public boolean isVoiceOverPlaying() {
        return voicePlayer != null;
    }

    private void syncAmbientAudioState() {
        if (ambientPlayer != null) {
            ambientPlayer.setVolume(sfxVolume * AMBIENT_RAIN_SCALE);
            ambientPlayer.setMute(!ambientActive || sfxMuted);
        }
    }

    // Toggles mute on/off for the background music.
    public void toggleMusicMute() {
        musicMuted = !musicMuted;
        if (bgmPlayer != null) {
            bgmPlayer.setMute(musicMuted);
        }
    }

    public boolean isMusicMuted() {
        return musicMuted;
    }

    // Creates a compact window control bar (Minimize — and Close ✕) for the top right
    public HBox createWindowControlBar() {
        Button minBtn = new Button("—");
        minBtn.getStyleClass().add("window-control-btn");
        minBtn.setFocusTraversable(false);
        minBtn.setOnAction(e -> {
            if (primaryStage != null) {
                primaryStage.setIconified(true);
            }
        });

        Button closeBtn = new Button("✕");
        closeBtn.getStyleClass().addAll("window-control-btn", "window-close-btn");
        closeBtn.setFocusTraversable(false);
        closeBtn.setOnAction(e -> {
            stop();
            Platform.exit();
        });

        HBox bar = new HBox(6, minBtn, closeBtn);
        bar.setAlignment(Pos.CENTER_RIGHT);
        bar.setMaxWidth(Region.USE_PREF_SIZE);
        bar.setMaxHeight(Region.USE_PREF_SIZE);
        return bar;
    }

    @Override
    public void stop() {
        stopTransitionAnimations();
        stopBackgroundMusic();
        stopVoiceOver();
        if (ambientPlayer != null) {
            ambientPlayer.stop();
            ambientPlayer.dispose();
            ambientPlayer = null;
        }
    }

    // Switches the screen to the character setup / start view
    public void showStart() {
        if (activeScene == null) {
            stopBusAmbience();
            stopVoiceOver();
            switchBackgroundMusic(BGM_MENU_PATH);
            this.stats = new RelationshipStats();
            this.momentum = new Momentum();
            this.activeEncounterView = null;

            StartView startView = new StartView(this);

            viewContainer = new StackPane(startView);
            viewContainer.setMinSize(0, 0);

            loadingLabel = new Label("Loading...");
            loadingLabel.getStyleClass().add("loading-label");

            loadingOverlay = new StackPane(loadingLabel);
            loadingOverlay.getStyleClass().add("loading-overlay");
            loadingOverlay.setOpacity(1.0);
            loadingOverlay.setVisible(true);
            loadingOverlay.setMouseTransparent(false);

            StackPane rootContainer = new StackPane(viewContainer, loadingOverlay);
            rootContainer.setMinSize(0, 0);

            Rectangle2D bounds = Screen.getPrimary().getBounds();
            activeScene = new Scene(rootContainer, bounds.getWidth(), bounds.getHeight());
            activeScene.setFill(Color.BLACK);
            try {
                String css = getClass().getResource("/com/sabaytayo/style.css").toExternalForm();
                activeScene.getStylesheets().add(css);
            } catch (Exception e) {
                System.err.println("Notice: Could not load style.css: " + e.getMessage());
            }
            primaryStage.setScene(activeScene);
            playInitialOpeningFade();
            return;
        }

        transitionWithFade("Returning to bus stop...", () -> {
            stopBusAmbience();
            stopVoiceOver();
            switchBackgroundMusic(BGM_MENU_PATH);
            this.stats = new RelationshipStats();
            this.momentum = new Momentum();
            this.activeEncounterView = null;
            viewContainer.getChildren().setAll(new StartView(this));
        });
    }

    // Switches the screen to the bus encounter dialogue view
    public void showEncounter() {
        transitionWithFade("Boarding the bus...", () -> {
            if (stranger != null) {
                stranger.setNameKnown(false);
            }
            Encounter encounter = new Encounter();
            activeEncounterView = new EncounterView(this, stats, momentum, encounter);
            viewContainer.getChildren().setAll(activeEncounterView);
        });
    }

    // Returns whether the active encounter has saved steps to rewind to from EndingView
    public boolean canReturnToEncounter() {
        return activeEncounterView != null && activeEncounterView.canStepBack();
    }

    // Rewinds from EndingView back to the last encounter beat/choice for debug testing
    public void returnToEncounter() {
        if (activeEncounterView == null || activeScene == null) {
            showStart();
            return;
        }
        activeEncounterView.restoreFromEnding();
        viewContainer.getChildren().setAll(activeEncounterView);
    }

    // Switches the screen to the final stats & outcome breakdown view
    public void showEnding() {
        stopVoiceOver();
        EndingView endingView = new EndingView(this, stats, momentum);
        viewContainer.getChildren().setAll(endingView);
    }

    private void playInitialOpeningFade() {
        stopTransitionAnimations();
        isTransitioning = true;
        transitionTimeline = new Timeline(
                new KeyFrame(Duration.ZERO,
                        new KeyValue(loadingOverlay.opacityProperty(), 1.0),
                        new KeyValue(loadingLabel.opacityProperty(), 1.0)),
                new KeyFrame(Duration.millis(220),
                        new KeyValue(loadingOverlay.opacityProperty(), 1.0),
                        new KeyValue(loadingLabel.opacityProperty(), 1.0)),
                new KeyFrame(Duration.millis(720),
                        new KeyValue(loadingOverlay.opacityProperty(), 0.0, Interpolator.EASE_OUT),
                        new KeyValue(loadingLabel.opacityProperty(), 0.0, Interpolator.EASE_OUT))
        );
        transitionTimeline.setOnFinished(e -> finishLoadingOverlay());
        transitionTimeline.play();
    }

    // Fades to a black loading screen, swaps the active view while hidden, then fades back in.
    private void transitionWithFade(String loadingText, Runnable swapViewAction) {
        if (isTransitioning || viewContainer == null || loadingOverlay == null) {
            return;
        }
        stopTransitionAnimations();
        isTransitioning = true;

        loadingLabel.setText(loadingText);
        loadingLabel.setOpacity(0.0);
        loadingOverlay.setOpacity(0.0);
        loadingOverlay.setVisible(true);
        loadingOverlay.setMouseTransparent(false);

        transitionTimeline = new Timeline(
                new KeyFrame(Duration.ZERO,
                        new KeyValue(loadingOverlay.opacityProperty(), 0.0),
                        new KeyValue(loadingLabel.opacityProperty(), 0.0)),
                new KeyFrame(Duration.millis(260),
                        new KeyValue(loadingOverlay.opacityProperty(), 1.0, Interpolator.EASE_IN),
                        new KeyValue(loadingLabel.opacityProperty(), 1.0, Interpolator.EASE_OUT))
        );
        transitionTimeline.setOnFinished(e -> {
            transitionTimeline = null;
            // Brief pause so JavaFX paints the black loading frame before heavy view construction
            transitionPause = new PauseTransition(Duration.millis(80));
            transitionPause.setOnFinished(ev -> {
                transitionPause = null;
                swapViewAction.run();
                transitionTimeline = new Timeline(
                        new KeyFrame(Duration.ZERO,
                                new KeyValue(loadingOverlay.opacityProperty(), 1.0),
                                new KeyValue(loadingLabel.opacityProperty(), 1.0)),
                        new KeyFrame(Duration.millis(380),
                                new KeyValue(loadingOverlay.opacityProperty(), 0.0, Interpolator.EASE_OUT),
                                new KeyValue(loadingLabel.opacityProperty(), 0.0, Interpolator.EASE_OUT))
                );
                transitionTimeline.setOnFinished(done -> finishLoadingOverlay());
                transitionTimeline.play();
            });
            transitionPause.play();
        });
        transitionTimeline.play();
    }

    public boolean isTransitioning() {
        return isTransitioning;
    }

    private void finishLoadingOverlay() {
        transitionTimeline = null;
        transitionPause = null;
        isTransitioning = false;
        if (loadingOverlay != null) {
            loadingOverlay.setOpacity(0.0);
            loadingOverlay.setVisible(false);
            loadingOverlay.setMouseTransparent(true);
        }
    }

    private void stopTransitionAnimations() {
        if (transitionTimeline != null) {
            transitionTimeline.stop();
            transitionTimeline = null;
        }
        if (transitionPause != null) {
            transitionPause.stop();
            transitionPause = null;
        }
        isTransitioning = false;
    }

    public Player getPlayer() {
        return player;
    }

    public void setPlayer(Player player) {
        this.player = player;
    }

    public Stranger getStranger() {
        return stranger;
    }

    public void setStranger(Stranger stranger) {
        this.stranger = stranger;
    }

    public String getPlayerName() {
        return player.getName();
    }

    public Pronouns getPlayerPronouns() {
        return player.getPronouns();
    }

    public Pronouns getStrangerPronouns() {
        return stranger.getPronouns();
    }

    public static void main(String[] args) {
        launch(args);
    }
}
