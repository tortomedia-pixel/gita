# Keep the methods that the web page calls through window.Android
-keepclassmembers class com.mahatrumedia.bhagavadgita.MainActivity$Bridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
