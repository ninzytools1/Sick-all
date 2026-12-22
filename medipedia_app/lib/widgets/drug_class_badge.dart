import 'package:flutter/material.dart';

class DrugClassBadge extends StatelessWidget {
  final String drugClass;

  const DrugClassBadge({super.key, required this.drugClass});

  @override
  Widget build(BuildContext context) {
    late final Color bgColor;
    late final Color dotColor;
    late final String label;
    late final String symbol;

    switch (drugClass) {
      case 'obat_bebas':
        bgColor = const Color(0xFFDCFCE7);
        dotColor = const Color(0xFF16A34A);
        label = 'Obat Bebas';
        symbol = 'OB';
        break;
      case 'obat_bebas_terbatas':
        bgColor = const Color(0xFFE0F2FE);
        dotColor = const Color(0xFF0284C7);
        label = 'Obat Bebas Terbatas';
        symbol = 'OBT';
        break;
      case 'herbal_suplemen':
        bgColor = const Color(0xFFECFCCB);
        dotColor = const Color(0xFF166534);
        label = 'Herbal / Suplemen';
        symbol = 'H';
        break;
      default:
        bgColor = const Color(0xFFFEE2E2);
        dotColor = const Color(0xFFDC2626);
        label = 'Obat Keras';
        symbol = 'K';
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: dotColor.withOpacity(0.5)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 20,
            height: 20,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: dotColor,
              shape: BoxShape.circle,
            ),
            child: Text(
              symbol,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 10,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
          const SizedBox(width: 6),
          Text(
            label,
            style: TextStyle(
              color: dotColor,
              fontSize: 12,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}
