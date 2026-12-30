package com.mahasharyat.app;

import static org.junit.Assert.*;
import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.media.MediaPlayer;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class OfflinePackageTest {
    @Test public void packagedVoicesOpenOffline() throws Exception {
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("com.mahasharyat.app", app.getPackageName());
        assertEquals(PackageManager.PERMISSION_DENIED, app.checkSelfPermission(Manifest.permission.INTERNET));
        String[] files = app.getAssets().list("public/audio/dialogues");
        assertNotNull(files);
        assertEquals(16, files.length);
        for (String file : files) {
            assertTrue(file.endsWith(".wav"));
            String path = CommentaryAsset.path(file.substring(0, file.length() - 4));
            assertNotNull(path);
            try (AssetFileDescriptor fd = app.getAssets().openFd(path)) {
                MediaPlayer player = new MediaPlayer();
                try {
                    player.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength());
                    player.prepare();
                    assertTrue(file, player.getDuration() > 0);
                } finally {
                    player.release();
                }
            }
        }
    }
}
