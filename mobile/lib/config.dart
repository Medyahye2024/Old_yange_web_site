/// Single place for the backend address. The app talks to the same API as the website.
class Config {
  static const String site = String.fromEnvironment('SITE', defaultValue: 'https://ould-yenge.pages.dev');
  static const String appVersion = '1.0.0';
}
