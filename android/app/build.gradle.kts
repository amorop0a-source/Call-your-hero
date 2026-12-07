plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }

android {
    namespace = "com.callofcharacters"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.callofcharacters"
        minSdk = 26
        targetSdk = 35
        versionCode = 4
        versionName = "1.2.0"
        // À fournir après déploiement : ./gradlew assembleDebug -PwebAppUrl=https://votre-service.example
        val webAppUrl = (project.findProperty("webAppUrl") as String?) ?: "https://TON-DOMAINE-HTTPS"
        buildConfigField("String", "WEB_APP_URL", "\"$webAppUrl\"")
    }
    buildFeatures { buildConfig = true }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}


dependencies {
    implementation("androidx.activity:activity-ktx:1.10.0")
    implementation("androidx.core:core-ktx:1.15.0")
}
