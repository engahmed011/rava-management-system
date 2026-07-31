import 'package:flutter/material.dart';

void main() {
  runApp(const RavaApp());
}

class RavaApp extends StatelessWidget {
  const RavaApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'RAVA Gaming Center',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark().copyWith(
        scaffoldBackgroundColor: const Color(0xFF0A0A0F),
        primaryColor: const Color(0xFF9333EA),
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFF9333EA),
          secondary: Color(0xFF6366F1),
          surface: Color(0xFF0F172A),
        ),
      ),
      home: const RavaHomeScreen(),
    );
  }
}

class RavaHomeScreen extends StatefulWidget {
  const RavaHomeScreen({Key? key}) : super(key: key);

  @override
  State<RavaHomeScreen> createState() => _RavaHomeScreenState();
}

class _RavaHomeScreenState extends State<RavaHomeScreen> {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('RAVA Gaming Center'),
        backgroundColor: const Color(0xFF0F172A),
      ),
      body: const Center(
        child: Text(
          'RAVA Clean Architecture Engine Ready',
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
      ),
    );
  }
}
