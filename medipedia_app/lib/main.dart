import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'core/theme/app_theme.dart';
import 'providers/app_state.dart';
import 'screens/disclaimer_screen.dart';
import 'screens/main_shell.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(
    ChangeNotifierProvider(
      create: (_) => AppState()..initialize(),
      child: const MedipediaApp(),
    ),
  );
}

class MedipediaApp extends StatelessWidget {
  const MedipediaApp({super.key});

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();

    return MaterialApp(
      title: 'Medipedia ID',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme(state.textScale),
      darkTheme: AppTheme.darkTheme(state.textScale),
      themeMode: state.isDarkMode ? ThemeMode.dark : ThemeMode.light,
      home: !state.isInitialized
          ? const Scaffold(body: Center(child: CircularProgressIndicator()))
          : (!state.disclaimerAccepted ? const DisclaimerScreen() : const MainShell()),
    );
  }
}
