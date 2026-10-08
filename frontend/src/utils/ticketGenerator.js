import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { COMPANY_INFO } from '@/constants/enums'; // <-- L'IMPORT

/**
 * Génère un ticket de caisse PDF
 * QR Code = uniquement le numéro de vente
 *
 * @param {Object} vente
 */
export async function genererTicketCaisse(vente) {

  const doc = new jsPDF({
    unit: 'mm',
    format: [80, 220]
  });

  const WIDTH = 80;
  const MARGIN = 5;
  let y = 8;

  /*
  ==================================
        EN-TÊTE
  ==================================
  */

  // QR CODE
  try {
    const qrCode = await QRCode.toDataURL(
      String(vente.numero),
      { width: 150, margin: 0 }
    );

    doc.addImage(qrCode, 'PNG', 55, 5, 20, 20);

  } catch(error){
    console.error("Erreur QR Code :", error);
  }

  // LOGO
  try {
    doc.addImage("/images/logo.png", "PNG", 5, 5, 25, 15);
  } catch {
    doc.setFont("helvetica","bold");
    doc.setFontSize(14);
    doc.text(COMPANY_INFO.nom, 18, 13, { align:"center" });
  }

  y = 30;

  /*
  ==================================
        TITRE
  ==================================
  */

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(COMPANY_INFO.nom, WIDTH/2, y, { align:"center" });
  
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(COMPANY_INFO.slogan, WIDTH/2, y, { align:"center" });
  
  y += 5;

  if(vente.magasin){
    doc.text(vente.magasin.nom, WIDTH/2, y, { align:"center" });
    y += 5;
  }

  /*
  ==================================
        INFORMATIONS
  ==================================
  */

  doc.line(MARGIN, y, WIDTH-MARGIN, y);
  y += 5;

  doc.setFontSize(8);
  doc.text(`Ticket : ${vente.numero}`, MARGIN, y);
  y += 4;

  doc.text(`Date : ${new Date(vente.date).toLocaleString('fr-FR')}`, MARGIN, y);
  y += 4;

  if(vente.caissier){
    doc.text(`Caissier : ${vente.caissier.prenom ?? ""} ${vente.caissier.nom ?? ""}`, MARGIN, y);
    y += 5;
  }

  /*
  ==================================
        CLIENT
  ==================================
  */

  if(vente.clientNom || vente.clientPrenom || vente.clientTelephone){
    doc.setFont("helvetica", "bold");
    doc.text("Client", MARGIN, y);
    y += 4;

    doc.setFont("helvetica", "normal");
    doc.text(`${vente.clientPrenom ?? ""} ${vente.clientNom ?? ""}`, MARGIN, y);
    y += 4;

    if(vente.clientTelephone){
      doc.text(`Tel : ${vente.clientTelephone}`, MARGIN, y);
      y += 4;
    }
  }

  /*
  ==================================
        ARTICLES
  ==================================
  */

  y += 3;

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    theme: "grid",
    styles: { fontSize: 7, cellPadding: 1.5 },
    headStyles: { fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: 30 },
      1: { cellWidth: 15, halign: "right" },
      2: { cellWidth: 10, halign: "center" },
      3: { cellWidth: 15, halign: "right" }
    },
    head: [["Produit", "PU", "Qté", "Total"]],
    body: vente.ligneVentes.map(ligne => [
      ligne.produit.categorie,
      `${Number(ligne.prixUnitaire).toFixed(0)} F`,
      ligne.quantite,
      `${(ligne.prixUnitaire * ligne.quantite).toFixed(0)} F`
    ])
  });

  y = doc.lastAutoTable.finalY + 6;

  /*
  ==================================
        TOTAL
  ==================================
  */

  doc.line(MARGIN, y, WIDTH-MARGIN, y);
  y += 6;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("TOTAL", MARGIN, y);
  doc.text(`${Number(vente.montantTotal).toFixed(0)} F`, WIDTH-MARGIN, y, { align:"right" });

  /*
  ==================================
        FOOTER (AVEC IFU)
  ==================================
  */

  y += 12;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("Tout article livré n'est ni repris ni changé", WIDTH/2, y, { align:"center" });
  
  y += 5;

  // On affiche l'IFU de l'entreprise
  doc.setFont("helvetica", "bold");
  doc.text(`IFU : ${COMPANY_INFO.ifu}`, WIDTH/2, y, { align:"center" });
  
  y += 5;

  doc.setFont("helvetica", "normal");
  const telMagasin = vente.magasin?.telephone ? `Tél : ${vente.magasin.telephone}` : COMPANY_INFO.contact;
  doc.text(telMagasin, WIDTH/2, y, { align:"center" });
    
  y += 5;
  doc.text(COMPANY_INFO.nom + " - Gestion commerciale", WIDTH/2, y, { align:"center" });

  /*
  Impression automatique
  */
  doc.autoPrint();
  window.open(doc.output("bloburl"), "_blank");
}