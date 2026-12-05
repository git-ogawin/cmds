
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { COMPANY_INFO } from '@/constants/enums';

const TICKET = {
  width: 58,
  height: 80,
  margin: 3,

  headerBottom: 17,
  footerTop: 71,

  // Début du tableau sur les pages suivantes.
  tableTop: 19,

  // Réserve uniquement l'espace du footer.
  // Le total n'est plus réservé sur chaque page.
  tableBottom: 10,
};

const WIDTH = TICKET.width;
const HEIGHT = TICKET.height;
const MARGIN = TICKET.margin;
const CONTENT_WIDTH = WIDTH - MARGIN * 2;

/**
 * Charge une image et la convertit en DataURL.
 */
async function chargerImage(url) {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Image introuvable : ${url}`);
    }

    const blob = await response.blob();

    return await new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;

      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.warn(error);
    return null;
  }
}

/**
 * Coupe un texte pour respecter une largeur maximale.
 */
function tronquerTexte(doc, texte, largeurMax) {
  let resultat = String(texte ?? '');

  if (doc.getTextWidth(resultat) <= largeurMax) {
    return resultat;
  }

  while (
    resultat.length > 0 &&
    doc.getTextWidth(`${resultat}...`) > largeurMax
  ) {
    resultat = resultat.slice(0, -1);
  }

  return `${resultat}...`;
}

/**
 * Dessine l'en-tête et le pied de page.
 * Cette fonction est appelée pour chaque page du tableau.
 */function dessinerEnTeteEtPied(doc, logo, qrCode, numero) {
  // ==================================
  // EN-TÊTE
  // ==================================

  // Logo à gauche
  if (logo) {
    doc.addImage(logo, 'PNG', 3, 3, 10, 10);
  }

  // QR Code à droite
  if (qrCode) {
    doc.addImage(qrCode, 'PNG', 45, 3, 10, 10);
  }

  // Nom de la société au centre
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);

  doc.text(
    COMPANY_INFO.nom,
    WIDTH / 2,
    7,
    { align: 'center' }
  );

  // Slogan
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.5);

  const slogan = doc.splitTextToSize(
    COMPANY_INFO.slogan,
    30
  );

  doc.text(slogan, WIDTH / 2, 10, {
    align: 'center',
  });

  // Numéro du ticket sous le slogan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);

  doc.text(
    `Ticket : ${numero}`,
    WIDTH / 2,
    15,
    { align: 'center' }
  );

  // Séparation de l'en-tête
  doc.setDrawColor(80);
  doc.setLineWidth(0.2);

  doc.line(
    MARGIN,
    TICKET.headerBottom,
    WIDTH - MARGIN,
    TICKET.headerBottom
  );

  // ==================================
  // PIED DE PAGE COMPACT
  // ==================================

  doc.setDrawColor(80);
  doc.setLineWidth(0.2);

  doc.line(
    MARGIN,
    TICKET.footerTop,
    WIDTH - MARGIN,
    TICKET.footerTop
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5);

  doc.text(
    "Tout article livré n'est ni repris ni changé",
    WIDTH / 2,
    74,
    { align: 'center' }
  );

  // IFU et RCCM
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(4.2);

  const ifu = COMPANY_INFO.ifu
    ? `IFU : ${COMPANY_INFO.ifu}`
    : '';

  const rccm = COMPANY_INFO.rccm
    ? `RCCM : ${COMPANY_INFO.rccm}`
    : '';

  doc.text(ifu, MARGIN, 78);

  doc.text(
    rccm,
    WIDTH - MARGIN,
    78,
    { align: 'right' }
  );
}
/**
 * Génère un ticket de caisse PDF.
 *
 * QR Code = uniquement le numéro de vente.
 * Largeur = 58 mm.
 * Hauteur = 80 mm par page.
 * En-tête et pied de page répétés sur chaque page.
 */
export async function genererTicketCaisse(vente) {
  // Ouvrir immédiatement la fenêtre pour éviter
  // le blocage du navigateur après les opérations asynchrones.
  const printWindow = window.open('', '_blank');

  if (!printWindow) {
    throw new Error(
      "Autorise les fenêtres contextuelles pour afficher le ticket."
    );
  }

  let pdfUrl = null;

  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: [WIDTH, HEIGHT],
      compress: true,
    });

   const numero = String(vente.numero ?? '');
    // ==================================
    // CHARGEMENT DES IMAGES
    // ==================================

    const [logo, qrCode] = await Promise.all([
      chargerImage(COMPANY_INFO.logo),

      QRCode.toDataURL(numero, {
        width: 200,
        margin: 0,
        errorCorrectionLevel: 'M',
      }),
    ]);

   // ==================================
// INFORMATIONS DE LA VENTE
// ==================================

let y = 21;

doc.setFont('helvetica', 'normal');
doc.setFontSize(5.5);

const dateVente = vente.date
  ? new Date(vente.date).toLocaleString('fr-FR')
  : 'Non renseignée';

doc.text(
  `Date : ${dateVente}`,
  MARGIN,
  y
);

y += 3.5;

if (vente.caissier) {
  const nomCaissier = [
    vente.caissier.prenom,
    vente.caissier.nom,
  ].filter(Boolean).join(' ');

  if (nomCaissier) {
    doc.text(
      `Caissier : ${nomCaissier}`,
      MARGIN,
      y
    );

    y += 3.5;
  }
}
    // ==================================
    // CLIENT : NOM ET TÉLÉPHONE SUR
    // LA MÊME LIGNE
    // ==================================

    const nomClient = [
      vente.clientPrenom,
      vente.clientNom,
    ].filter(Boolean).join(' ');

    if (nomClient || vente.clientTelephone) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.5);

      const nomAffiche = nomClient
        ? `Client : ${nomClient}`
        : '';

      const telephoneAffiche = vente.clientTelephone
        ? `Tél : ${vente.clientTelephone}`
        : '';

      const largeurNom = 32;
      const largeurTelephone = 20;

      doc.text(
        tronquerTexte(doc, nomAffiche, largeurNom),
        MARGIN,
        y
      );

      doc.text(
        tronquerTexte(doc, telephoneAffiche, largeurTelephone),
        WIDTH - MARGIN,
        y,
        { align: 'right' }
      );

      y += 4;
    }

    // ==================================
    // MAGASIN
    // ==================================

    if (vente.magasin?.nom) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);

      doc.text(
        tronquerTexte(doc, vente.magasin.nom, CONTENT_WIDTH),
        MARGIN,
        y
      );

      y += 4;
    }

    // Séparation des informations et des articles
    doc.setDrawColor(150);
    doc.setLineWidth(0.15);

    doc.line(
      MARGIN,
      y,
      WIDTH - MARGIN,
      y
    );

    y += 2;

    // ==================================
    // ARTICLES
    // ==================================

    const lignesVente = Array.isArray(vente.ligneVentes)
      ? vente.ligneVentes
      : [];

    const body = lignesVente.map((ligne) => {
      const prixUnitaire = Number(ligne.prixUnitaire) || 0;
      const quantite = Number(ligne.quantite) || 0;
      const totalLigne = prixUnitaire * quantite;

      const nomProduit =
        ligne.produit?.nom ??
        ligne.produit?.categorie ??
        'Article';

      return [
        String(nomProduit),
        `${prixUnitaire.toFixed(0)}`,
        String(quantite),
        `${totalLigne.toFixed(0)}`,
      ];
    });

    autoTable(doc, {
      startY: y,

      margin: {
        top: TICKET.tableTop,
        bottom: TICKET.tableBottom,
        left: MARGIN,
        right: MARGIN,
      },

      // Répéter l'en-tête du tableau
      // sur chaque page.
      showHead: 'everyPage',

      pageBreak: 'auto',
      rowPageBreak: 'avoid',

      theme: 'grid',

      styles: {
        font: 'helvetica',
        fontSize: 5.5,
        cellPadding: 0.7,
        overflow: 'linebreak',
        valign: 'middle',
        lineWidth: 0.1,
      },

      headStyles: {
        fontStyle: 'bold',
        fontSize: 5.5,
        halign: 'center',
      },

      columnStyles: {
        0: {
          cellWidth: 23,
          halign: 'left',
        },
        1: {
          cellWidth: 9,
          halign: 'right',
        },
        2: {
          cellWidth: 6,
          halign: 'center',
        },
        3: {
          cellWidth: 11,
          halign: 'right',
        },
      },

      head: [[
        'Produit',
        'PU',
        'Qté',
        'Total',
      ]],

      body,

      // En-tête et pied de page sur TOUTES les pages.
      didDrawPage: () => {
        dessinerEnTeteEtPied(doc, logo, qrCode, numero);
      },
    });

    // ==================================
    // TOTAL
    // ==================================

    let totalY = doc.lastAutoTable.finalY + 4;

    // La marge basse du tableau réserve l'espace nécessaire
    // pour le total et le pied de page.
    const montantTotal = Number(vente.montantTotal) || 0;

    doc.setDrawColor(80);
    doc.setLineWidth(0.2);

    doc.line(
      MARGIN,
      totalY,
      WIDTH - MARGIN,
      totalY
    );

    totalY += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);

    doc.text('TOTAL', MARGIN, totalY);

    doc.text(
      `${montantTotal.toFixed(0)} F`,
      WIDTH - MARGIN,
      totalY,
      { align: 'right' }
    );

    // ==================================
    // IMPRESSION
    // ==================================

    doc.autoPrint();

    const pdfBlob = doc.output('blob');
    pdfUrl = URL.createObjectURL(pdfBlob);

    printWindow.location.href = pdfUrl;

    // Libérer l'URL après le chargement du PDF.
    setTimeout(() => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
        pdfUrl = null;
      }
    }, 60000);

  } catch (error) {
    printWindow.close();

    if (pdfUrl) {
      URL.revokeObjectURL(pdfUrl);
    }

    console.error(
      'Erreur lors de la génération du ticket :',
      error
    );

    throw error;
  }
}
