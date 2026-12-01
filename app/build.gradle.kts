import java.util.Properties

plugins {
    id("com.android.application")
}

// Release signing: put your upload key details in keystore.properties (never commit it),
// or provide them as environment variables (used by the GitHub Actions workflow).
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun signingValue(key: String, env: String): String? =
    keystoreProps.getProperty(key) ?: System.getenv(env)

val releaseStoreFile = signingValue("storeFile", "GITA_KEYSTORE_FILE")

android {
    namespace = "com.mahatrumedia.bhagavadgita"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.mahatrumedia.bhagavadgita"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }

    signingConfigs {
        if (releaseStoreFile != null) {
            create("release") {
                storeFile = rootProject.file(releaseStoreFile)
                storePassword = signingValue("storePassword", "GITA_KEYSTORE_PASSWORD")
                keyAlias = signingValue("keyAlias", "GITA_KEY_ALIAS")
                keyPassword = signingValue("keyPassword", "GITA_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (releaseStoreFile != null) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.14.0")
}
