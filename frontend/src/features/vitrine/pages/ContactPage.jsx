import { useState } from 'react';
import { vitrineApi } from '@/api/vitrine';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { COMPANY_INFO } from '@/constants/enums';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  User,
  Send,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

const FORM_INITIAL = {
  nom: '',
  email: '',
  telephone: '',
  message: '',
};

export default function ContactPage() {
  const [form, setForm] = useState(FORM_INITIAL);

  const [errors, setErrors] = useState({});
  const [errorGlobal, setErrorGlobal] = useState(null);

  const [succes, setSucces] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  /**
   * =========================================================
   * VALIDATION DU TÉLÉPHONE
   * =========================================================
   *
   * Règle :
   * - exactement 10 chiffres
   * - commence obligatoirement par 01
   */
  const telephoneValide = (telephone) => {
    return /^01\d{8}$/.test(telephone);
  };

  /**
   * =========================================================
   * VALIDATION DU FORMULAIRE
   * =========================================================
   */
  const validerFormulaire = () => {
    const nouvellesErreurs = {};

    const nom = form.nom.trim();
    const email = form.email.trim();
    const telephone = form.telephone.trim();
    const message = form.message.trim();

    // Nom
    if (!nom) {
      nouvellesErreurs.nom = 'Veuillez renseigner votre nom.';
    } else if (nom.length < 2) {
      nouvellesErreurs.nom = 'Le nom doit contenir au moins 2 caractères.';
    }

    // Email
    if (!email) {
      nouvellesErreurs.email = 'Veuillez renseigner votre adresse email.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nouvellesErreurs.email = 'Veuillez renseigner une adresse email valide.';
    }

    // Téléphone obligatoire dans notre formulaire
    if (!telephone) {
      nouvellesErreurs.telephone =
        'Veuillez renseigner votre numéro de téléphone.';
    } else if (!telephoneValide(telephone)) {
      nouvellesErreurs.telephone =
        'Le numéro doit commencer par 01 et contenir exactement 10 chiffres.';
    }

    // Message
    if (!message) {
      nouvellesErreurs.message = 'Veuillez saisir votre message.';
    } else if (message.length < 10) {
      nouvellesErreurs.message =
        'Votre message doit contenir au moins 10 caractères.';
    } else if (message.length > 3000) {
      nouvellesErreurs.message =
        'Votre message ne peut pas dépasser 3000 caractères.';
    }

    setErrors(nouvellesErreurs);

    return Object.keys(nouvellesErreurs).length === 0;
  };

  /**
   * =========================================================
   * MODIFICATION D'UN CHAMP
   * =========================================================
   */
  const modifierChamp = (champ, valeur) => {
    let nouvelleValeur = valeur;

    /**
     * Téléphone :
     * On conserve uniquement les chiffres.
     * Puis on limite à 10 caractères.
     */
    if (champ === 'telephone') {
      nouvelleValeur = valeur
        .replace(/\D/g, '')
        .slice(0, 10);
    }

    setForm((ancien) => ({
      ...ancien,
      [champ]: nouvelleValeur,
    }));

    /**
     * Efface l'erreur du champ dès que l'utilisateur
     * recommence à le corriger.
     */
    if (errors[champ]) {
      setErrors((ancien) => ({
        ...ancien,
        [champ]: undefined,
      }));
    }

    if (errorGlobal) {
      setErrorGlobal(null);
    }
  };

  /**
   * =========================================================
   * ENVOI
   * =========================================================
   */
  async function handleSubmit(e) {
    e.preventDefault();

    setErrorGlobal(null);

    const formulaireValide = validerFormulaire();

    if (!formulaireValide) {
      return;
    }

    setSubmitting(true);

    try {
      await vitrineApi.contact({
        nom: form.nom.trim(),
        email: form.email.trim(),
        telephone: form.telephone.trim(),
        message: form.message.trim(),
      });

      setSucces(true);
      setForm(FORM_INITIAL);
      setErrors({});
    } catch (err) {
      setErrorGlobal(
        err?.message ||
          "Une erreur est survenue lors de l'envoi du message. Veuillez réessayer."
      );
    } finally {
      setSubmitting(false);
    }
  }

  /**
   * =========================================================
   * NOUVEAU MESSAGE
   * =========================================================
   */
  const nouveauMessage = () => {
    setSucces(false);
    setErrors({});
    setErrorGlobal(null);
    setForm(FORM_INITIAL);
  };

  return (
    <div className="min-h-screen bg-background">

      {/* =====================================================
          HERO
      ===================================================== */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">

        {/* Décorations */}
        <div className="absolute -top-40 -right-40 w-[420px] h-[420px] rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-[420px] h-[420px] rounded-full bg-white/10 blur-3xl" />

        <div className="relative max-w-6xl mx-auto px-6 py-20 md:py-24">

          <div className="max-w-3xl mx-auto text-center">

            <div
              className="
                inline-flex
                items-center
                gap-2
                px-4
                py-2
                rounded-full
                bg-white/10
                border
                border-white/20
                backdrop-blur-md
                text-sm
                font-semibold
                animate-[fadeInUp_0.6s_ease-out]
              "
            >
              <Sparkles className="w-4 h-4" />
              <span>Nous sommes à votre écoute</span>
            </div>

            <h1
              className="
                mt-7
                text-4xl
                sm:text-5xl
                md:text-6xl
                font-black
                tracking-tight
                leading-tight
                animate-[fadeInUp_0.8s_ease-out]
              "
            >
              Parlons de
              <span className="block text-white/80">
                votre besoin.
              </span>
            </h1>

            <p
              className="
                mt-6
                max-w-2xl
                mx-auto
                text-lg
                md:text-xl
                text-primary-foreground/80
                leading-relaxed
                animate-[fadeInUp_1s_ease-out]
              "
            >
              Une question, une demande professionnelle ou besoin
              d'informations sur nos produits ? Notre équipe est là
              pour vous répondre.
            </p>

          </div>

        </div>
      </section>


      {/* =====================================================
          CONTENU PRINCIPAL
      ===================================================== */}
      <section className="max-w-6xl mx-auto px-6 py-16 md:py-20">

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 items-start">

          {/* =================================================
              INFORMATIONS
          ================================================= */}
          <div className="lg:col-span-2">

            <div className="mb-8">

              <div className="inline-flex items-center gap-2 text-primary text-sm font-bold uppercase tracking-wider">
                <span className="w-8 h-[2px] bg-primary rounded-full" />
                Contact
              </div>

              <h2 className="mt-4 text-3xl md:text-4xl font-black tracking-tight">
                Une équipe
                <span className="text-primary"> à votre écoute.</span>
              </h2>

              <p className="mt-4 text-muted-foreground leading-relaxed">
                Remplissez le formulaire et envoyez-nous votre demande.
                Nous vous répondrons dans les meilleurs délais.
              </p>

            </div>


            {/* Carte téléphone */}
            <div
              className="
                group
                rounded-2xl
                border
                bg-card
                p-5
                shadow-sm
                hover:shadow-lg
                hover:-translate-y-1
                transition-all
                duration-300
              "
            >
              <div className="flex items-start gap-4">

                <div
                  className="
                    w-12
                    h-12
                    shrink-0
                    rounded-xl
                    bg-primary/10
                    flex
                    items-center
                    justify-center
                    group-hover:bg-primary
                    transition-colors
                    duration-300
                  "
                >
                  <Phone
                    className="
                      w-5
                      h-5
                      text-primary
                      group-hover:text-primary-foreground
                      transition-colors
                    "
                  />
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Téléphone
                  </p>

                  <p className="mt-1 font-bold">
                    01 96 14 87 51
                  </p>

                  <p className="text-sm text-muted-foreground">
                    01 68 31 66 34
                  </p>
                </div>

              </div>
            </div>


            {/* Carte email */}
            <div
              className="
                group
                mt-4
                rounded-2xl
                border
                bg-card
                p-5
                shadow-sm
                hover:shadow-lg
                hover:-translate-y-1
                transition-all
                duration-300
              "
            >
              <div className="flex items-start gap-4">

                <div
                  className="
                    w-12
                    h-12
                    shrink-0
                    rounded-xl
                    bg-primary/10
                    flex
                    items-center
                    justify-center
                    group-hover:bg-primary
                    transition-colors
                    duration-300
                  "
                >
                  <Mail
                    className="
                      w-5
                      h-5
                      text-primary
                      group-hover:text-primary-foreground
                      transition-colors
                    "
                  />
                </div>

                <div className="min-w-0">

                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Email
                  </p>

                  <a
                    href="mailto:no-reply@cmds.bj"
                    className="
                      mt-1
                      block
                      font-semibold
                      break-all
                      hover:text-primary
                      transition-colors
                    "
                  >
                    {COMPANY_INFO.contactEmail}
                  </a>

                </div>

              </div>
            </div>


            {/* Carte adresse */}
            <div
              className="
                group
                mt-4
                rounded-2xl
                border
                bg-card
                p-5
                shadow-sm
                hover:shadow-lg
                hover:-translate-y-1
                transition-all
                duration-300
              "
            >
              <div className="flex items-start gap-4">

                <div
                  className="
                    w-12
                    h-12
                    shrink-0
                    rounded-xl
                    bg-primary/10
                    flex
                    items-center
                    justify-center
                    group-hover:bg-primary
                    transition-colors
                    duration-300
                  "
                >
                  <User
                    className="
                      w-5
                      h-5
                      text-primary
                      group-hover:text-primary-foreground
                      transition-colors
                    "
                  />
                </div>

                <div>

                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Localisation
                  </p>

                  <p className="mt-1 font-semibold">
                    Okedaman, Bénin
                  </p>

                  <p className="text-sm text-muted-foreground">
                    CMDS SARL
                  </p>

                </div>

              </div>
            </div>

          </div>


          {/* =================================================
              FORMULAIRE
          ================================================= */}
          <div className="lg:col-span-3">

            <Card
              className="
                overflow-hidden
                rounded-3xl
                border
                shadow-xl
              "
            >

              <CardContent className="p-6 sm:p-8 md:p-10">

                {succes ? (

                  /* =========================================
                     SUCCÈS
                  ========================================= */
                  <div
                    className="
                      min-h-[500px]
                      flex
                      flex-col
                      items-center
                      justify-center
                      text-center
                      animate-[fadeInUp_0.6s_ease-out]
                    "
                  >

                    <div className="relative">

                      <div className="absolute inset-0 rounded-full bg-green-500/20 blur-2xl animate-pulse" />

                      <div
                        className="
                          relative
                          w-24
                          h-24
                          rounded-full
                          bg-green-500/10
                          border
                          border-green-500/20
                          flex
                          items-center
                          justify-center
                        "
                      >
                        <CheckCircle2 className="w-12 h-12 text-green-600" />
                      </div>

                    </div>

                    <h2 className="mt-8 text-2xl md:text-3xl font-black">
                      Message envoyé !
                    </h2>

                    <p className="mt-3 max-w-md text-muted-foreground leading-relaxed">
                      Merci pour votre message. Notre équipe va prendre
                      connaissance de votre demande et vous répondra
                      dans les meilleurs délais.
                    </p>

                    <Button
                      variant="outline"
                      onClick={nouveauMessage}
                      className="
                        mt-8
                        h-11
                        px-6
                        rounded-xl
                        hover:bg-primary
                        hover:text-primary-foreground
                        transition-all
                      "
                    >
                      Envoyer un autre message
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>

                  </div>

                ) : (

                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-6"
                  >

                    {/* En-tête formulaire */}
                    <div>

                      <div className="flex items-center gap-3">

                        <div
                          className="
                            w-11
                            h-11
                            rounded-xl
                            bg-primary/10
                            flex
                            items-center
                            justify-center
                          "
                        >
                          <MessageSquare className="w-5 h-5 text-primary" />
                        </div>

                        <div>
                          <h2 className="text-xl font-black">
                            Envoyez-nous un message
                          </h2>

                          <p className="text-sm text-muted-foreground">
                            Tous les champs marqués sont obligatoires.
                          </p>
                        </div>

                      </div>

                    </div>


                    {/* Erreur globale */}
                    {errorGlobal && (
                      <div
                        className="
                          rounded-xl
                          border
                          border-destructive/20
                          bg-destructive/10
                          px-4
                          py-3
                          text-sm
                          text-destructive
                          flex
                          items-start
                          gap-3
                          animate-[shake_0.4s_ease-out]
                        "
                      >
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />

                        <span>
                          {errorGlobal}
                        </span>
                      </div>
                    )}


                    {/* =======================================
                        NOM + TÉLÉPHONE
                    ======================================= */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                      {/* Nom */}
                      <div className="space-y-2">

                        <label
                          htmlFor="nom"
                          className="text-sm font-semibold"
                        >
                          Nom complet
                        </label>

                        <div className="relative">

                          <User
                            className="
                              absolute
                              left-3
                              top-1/2
                              -translate-y-1/2
                              w-4
                              h-4
                              text-muted-foreground
                              pointer-events-none
                            "
                          />

                          <Input
                            id="nom"
                            name="nom"
                            value={form.nom}
                            onChange={(e) =>
                              modifierChamp('nom', e.target.value)
                            }
                            placeholder="Votre nom"
                            autoComplete="name"
                            className={`
                              pl-10
                              h-11
                              rounded-xl
                              ${
                                errors.nom
                                  ? 'border-destructive focus-visible:ring-destructive'
                                  : ''
                              }
                            `}
                            disabled={submitting}
                          />

                        </div>

                        {errors.nom && (
                          <p className="text-xs text-destructive flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" />
                            {errors.nom}
                          </p>
                        )}

                      </div>


                      {/* Téléphone */}
                      <div className="space-y-2">

                        <label
                          htmlFor="telephone"
                          className="text-sm font-semibold"
                        >
                          Téléphone
                        </label>

                        <div className="relative">

                          <Phone
                            className="
                              absolute
                              left-3
                              top-1/2
                              -translate-y-1/2
                              w-4
                              h-4
                              text-muted-foreground
                              pointer-events-none
                            "
                          />

                          <Input
                            id="telephone"
                            name="telephone"
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel"
                            maxLength={10}
                            value={form.telephone}
                            onChange={(e) =>
                              modifierChamp(
                                'telephone',
                                e.target.value
                              )
                            }
                            placeholder="01XXXXXXXX"
                            className={`
                              pl-10
                              h-11
                              rounded-xl
                              tracking-wide
                              ${
                                errors.telephone
                                  ? 'border-destructive focus-visible:ring-destructive'
                                  : ''
                              }
                            `}
                            disabled={submitting}
                          />

                        </div>

                        <div className="flex items-center justify-between">

                          {errors.telephone ? (
                            <p className="text-xs text-destructive flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5" />
                              {errors.telephone}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              10 chiffres, commençant par 01
                            </p>
                          )}

                          <span
                            className={`
                              text-xs
                              ${
                                form.telephone.length === 10
                                  ? 'text-green-600 font-semibold'
                                  : 'text-muted-foreground'
                              }
                            `}
                          >
                            {form.telephone.length}/10
                          </span>

                        </div>

                      </div>

                    </div>


                    {/* =======================================
                        EMAIL
                    ======================================= */}
                    <div className="space-y-2">

                      <label
                        htmlFor="email"
                        className="text-sm font-semibold"
                      >
                        Adresse email
                      </label>

                      <div className="relative">

                        <Mail
                          className="
                            absolute
                            left-3
                            top-1/2
                            -translate-y-1/2
                            w-4
                            h-4
                            text-muted-foreground
                            pointer-events-none
                          "
                        />

                        <Input
                          id="email"
                          name="email"
                          type="email"
                          value={form.email}
                          onChange={(e) =>
                            modifierChamp('email', e.target.value)
                          }
                          placeholder="vous@exemple.com"
                          autoComplete="email"
                          className={`
                            pl-10
                            h-11
                            rounded-xl
                            ${
                              errors.email
                                ? 'border-destructive focus-visible:ring-destructive'
                                : ''
                            }
                          `}
                          disabled={submitting}
                        />

                      </div>

                      {errors.email && (
                        <p className="text-xs text-destructive flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          {errors.email}
                        </p>
                      )}

                    </div>


                    {/* =======================================
                        MESSAGE
                    ======================================= */}
                    <div className="space-y-2">

                      <div className="flex items-center justify-between">

                        <label
                          htmlFor="message"
                          className="text-sm font-semibold"
                        >
                          Votre message
                        </label>

                        <span className="text-xs text-muted-foreground">
                          {form.message.length}/3000
                        </span>

                      </div>

                      <textarea
                        id="message"
                        name="message"
                        value={form.message}
                        onChange={(e) =>
                          modifierChamp('message', e.target.value)
                        }
                        placeholder="Décrivez votre demande..."
                        required
                        maxLength={3000}
                        rows={7}
                        disabled={submitting}
                        className={`
                          flex
                          w-full
                          rounded-xl
                          border
                          border-input
                          bg-card
                          px-4
                          py-3
                          text-sm
                          shadow-sm
                          placeholder:text-muted-foreground
                          focus-visible:outline-none
                          focus-visible:ring-1
                          focus-visible:ring-ring
                          resize-none
                          transition-colors
                          ${
                            errors.message
                              ? 'border-destructive focus-visible:ring-destructive'
                              : ''
                          }
                        `}
                      />

                      {errors.message && (
                        <p className="text-xs text-destructive flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          {errors.message}
                        </p>
                      )}

                    </div>


                    {/* =======================================
                        BOUTON
                    ======================================= */}
                    <Button
                      type="submit"
                      className="
                        w-full
                        h-12
                        rounded-xl
                        font-bold
                        text-base
                        shadow-lg
                        hover:shadow-xl
                        hover:scale-[1.01]
                        transition-all
                      "
                      disabled={submitting}
                    >

                      {submitting ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Envoi en cours...
                        </>
                      ) : (
                        <>
                          <Send className="w-5 h-5 mr-2" />
                          Envoyer mon message
                        </>
                      )}

                    </Button>


                    <p className="text-center text-xs text-muted-foreground">
                      En envoyant ce formulaire, vous acceptez que CMDS Sarl
                      utilise ces informations uniquement pour répondre à votre demande.
                    </p>

                  </form>

                )}

              </CardContent>

            </Card>

          </div>

        </div>

      </section>


      {/* =====================================================
          ANIMATIONS
      ===================================================== */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes shake {
          0%, 100% {
            transform: translateX(0);
          }

          25% {
            transform: translateX(-4px);
          }

          50% {
            transform: translateX(4px);
          }

          75% {
            transform: translateX(-2px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>

    </div>
  );
}